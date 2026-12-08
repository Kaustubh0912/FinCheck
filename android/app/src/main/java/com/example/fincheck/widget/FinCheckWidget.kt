package com.example.fincheck.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.text.format.DateUtils
import android.view.View
import android.widget.RemoteViews
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.example.fincheck.MainActivity
import com.example.fincheck.R
import com.example.fincheck.api.WidgetData

class FinCheckWidget : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH) {
            val workRequest = OneTimeWorkRequestBuilder<WidgetRefreshWorker>().build()
            WorkManager.getInstance(context).enqueue(workRequest)

            val appWidgetManager = AppWidgetManager.getInstance(context)
            val appWidgetIds = appWidgetManager.getAppWidgetIds(
                ComponentName(context, FinCheckWidget::class.java)
            )
            for (appWidgetId in appWidgetIds) {
                val views = RemoteViews(context.packageName, R.layout.widget_layout)
                views.setTextViewText(R.id.widget_last_updated, "Updating...")
                appWidgetManager.updateAppWidget(appWidgetId, views)
            }
        }
    }

    companion object {
        const val ACTION_REFRESH = "com.example.fincheck.widget.ACTION_REFRESH"

        internal fun sendUpdateBroadcast(context: Context, appWidgetIds: IntArray? = null) {
            val ids = appWidgetIds ?: AppWidgetManager.getInstance(context)
                .getAppWidgetIds(ComponentName(context, FinCheckWidget::class.java))
            val updateIntent = Intent(context, FinCheckWidget::class.java).apply {
                action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
            }
            context.sendBroadcast(updateIntent)
        }

        internal fun updateAppWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val prefs = WidgetPrefs(context)
            val views = RemoteViews(context.packageName, R.layout.widget_layout)

            if (prefs.jwtToken == null) {
                bindUnauthenticatedState(context, views, appWidgetId)
            } else {
                bindAuthenticatedState(context, views, prefs.cachedSummary)
            }

            bindRefreshAction(context, views)
            appWidgetManager.updateAppWidget(appWidgetId, views)
        }

        private fun bindUnauthenticatedState(
            context: Context,
            views: RemoteViews,
            appWidgetId: Int
        ) {
            applyTheme(
                views,
                widgetThemeFor(WidgetSpendingStatus.NEUTRAL),
                WidgetSpendingStatus.NEUTRAL,
                0
            )
            views.setTextViewText(R.id.widget_net_worth, "Tap to setup")
            views.setTextViewText(R.id.widget_today_expense, "--")
            views.setTextViewText(R.id.widget_daily_limit, "--")
            views.setTextViewText(R.id.widget_last_updated, "Needs login")

            val configIntent = Intent(context, WidgetConfigActivity::class.java).apply {
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
            }
            val configPendingIntent = PendingIntent.getActivity(
                context,
                appWidgetId,
                configIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_container, configPendingIntent)
        }

        private fun bindAuthenticatedState(
            context: Context,
            views: RemoteViews,
            cachedJson: String?
        ) {
            var status = WidgetSpendingStatus.NEUTRAL
            var spendingProgress = 0

            if (cachedJson != null) {
                try {
                    val data = WidgetDataJson.fromJson(cachedJson)
                    if (data != null) {
                        val metrics = bindCachedData(context, views, data)
                        status = metrics.status
                        spendingProgress = metrics.spendingProgress
                    }
                } catch (e: Exception) {
                    e.printStackTrace()
                }
            }

            applyTheme(views, widgetThemeFor(status), status, spendingProgress)

            val mainIntent = Intent(context, MainActivity::class.java)
            val mainPendingIntent = PendingIntent.getActivity(
                context,
                0,
                mainIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_container, mainPendingIntent)
        }

        private fun bindCachedData(
            context: Context,
            views: RemoteViews,
            data: WidgetData
        ): DailyBudgetMetrics {
            val format = createCurrencyFormatter(data.currency)
            views.setTextViewText(R.id.widget_net_worth, format.format(data.netWorth / 100.0))
            views.setTextViewText(R.id.widget_today_expense, format.format(data.todayExpense / 100.0))

            val metrics = evaluateDailyBudget(
                monthlyBudget = data.monthlyBudget,
                monthlyExpense = data.monthlyExpense,
                todayExpense = data.todayExpense
            )

            val limitText = metrics.todaysBudget?.let { format.format(it / 100.0) } ?: "--"
            views.setTextViewText(R.id.widget_daily_limit, limitText)

            val timeString = DateUtils.formatDateTime(
                context,
                data.timestamp,
                DateUtils.FORMAT_SHOW_TIME
            )
            views.setTextViewText(R.id.widget_last_updated, "Updated $timeString")
            return metrics
        }

        private fun bindRefreshAction(context: Context, views: RemoteViews) {
            val refreshIntent = Intent(context, FinCheckWidget::class.java).apply {
                action = ACTION_REFRESH
            }
            val refreshPendingIntent = PendingIntent.getBroadcast(
                context,
                0,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_refresh_btn, refreshPendingIntent)
        }

        private fun applyTheme(
            views: RemoteViews,
            theme: WidgetTheme,
            status: WidgetSpendingStatus,
            spendingProgress: Int
        ) {
            views.setTextViewText(R.id.widget_title, theme.titleText)
            views.setTextColor(R.id.widget_title, theme.titleColor)
            views.setInt(R.id.widget_container, "setBackgroundResource", theme.backgroundRes)
            views.setInt(R.id.widget_daily_tile, "setBackgroundResource", theme.tileBackgroundRes)
            views.setInt(R.id.widget_spent_tile, "setBackgroundResource", theme.tileBackgroundRes)
            views.setInt(R.id.widget_refresh_btn, "setBackgroundResource", theme.refreshBackgroundRes)
            views.setTextColor(R.id.widget_daily_limit, theme.limitColor)
            views.setTextColor(R.id.widget_today_expense, theme.expenseColor)
            views.setTextColor(R.id.widget_progress_label, theme.labelColor)

            views.setViewVisibility(
                R.id.widget_spending_progress,
                if (status == WidgetSpendingStatus.NEUTRAL || status == WidgetSpendingStatus.SAFE) View.VISIBLE else View.GONE
            )
            views.setViewVisibility(
                R.id.widget_spending_progress_warning,
                if (status == WidgetSpendingStatus.WARNING) View.VISIBLE else View.GONE
            )
            views.setViewVisibility(
                R.id.widget_spending_progress_danger,
                if (status == WidgetSpendingStatus.DANGER) View.VISIBLE else View.GONE
            )

            val activeProgressId = when (status) {
                WidgetSpendingStatus.NEUTRAL, WidgetSpendingStatus.SAFE -> R.id.widget_spending_progress
                WidgetSpendingStatus.WARNING -> R.id.widget_spending_progress_warning
                WidgetSpendingStatus.DANGER -> R.id.widget_spending_progress_danger
            }
            views.setProgressBar(activeProgressId, 100, spendingProgress, false)
        }
    }
}
