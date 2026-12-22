package com.example.fincheck.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.text.format.DateUtils
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import androidx.work.ExistingWorkPolicy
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

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions)
        updateAppWidget(context, appWidgetManager, appWidgetId)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH) {
            val prefs = WidgetPrefs(context)
            val appWidgetManager = AppWidgetManager.getInstance(context)
            val appWidgetIds = appWidgetManager.getAppWidgetIds(
                ComponentName(context, FinCheckWidget::class.java)
            )
            if (prefs.jwtToken == null) {
                for (appWidgetId in appWidgetIds) {
                    updateAppWidget(context, appWidgetManager, appWidgetId, isUpdating = false)
                }
                return
            }

            val workRequest = OneTimeWorkRequestBuilder<WidgetRefreshWorker>().build()
            WorkManager.getInstance(context).enqueueUniqueWork(
                UNIQUE_MANUAL_REFRESH_WORK_NAME,
                ExistingWorkPolicy.REPLACE,
                workRequest
            )

            // Rebind full cached state with "Updating…" so balances and click intents never flash blank
            for (appWidgetId in appWidgetIds) {
                updateAppWidget(context, appWidgetManager, appWidgetId, isUpdating = true)
            }
        }
    }

    companion object {
        const val ACTION_REFRESH = "com.example.fincheck.widget.ACTION_REFRESH"
        private const val UNIQUE_MANUAL_REFRESH_WORK_NAME = "WidgetManualRefresh"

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
            appWidgetId: Int,
            isUpdating: Boolean = false
        ) {
            val prefs = WidgetPrefs(context)
            val remoteViews = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                // Provide responsive size buckets so the launcher picks compact vs standard for the actual cell height
                val compactViews = buildRemoteViews(context, appWidgetId, R.layout.widget_layout_compact, prefs, isUpdating)
                val standardViews = buildRemoteViews(context, appWidgetId, R.layout.widget_layout, prefs, isUpdating)
                RemoteViews(
                    mapOf(
                        SizeF(180f, 80f) to compactViews,
                        SizeF(180f, (COMPACT_WIDGET_MAX_HEIGHT_DP + 1).toFloat()) to standardViews,
                    )
                )
            } else {
                val options = appWidgetManager.getAppWidgetOptions(appWidgetId)
                val isPortrait = context.resources.configuration.orientation == Configuration.ORIENTATION_PORTRAIT
                val effectiveHeightDp = effectiveWidgetHeightDp(
                    minHeightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0),
                    maxHeightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0),
                    isPortrait = isPortrait,
                )
                val layoutRes = if (isCompactWidgetHeight(effectiveHeightDp)) {
                    R.layout.widget_layout_compact
                } else {
                    R.layout.widget_layout
                }
                buildRemoteViews(context, appWidgetId, layoutRes, prefs, isUpdating)
            }

            appWidgetManager.updateAppWidget(appWidgetId, remoteViews)
        }

        private fun buildRemoteViews(
            context: Context,
            appWidgetId: Int,
            layoutRes: Int,
            prefs: WidgetPrefs,
            isUpdating: Boolean,
        ): RemoteViews {
            val views = RemoteViews(context.packageName, layoutRes)

            if (prefs.jwtToken == null) {
                bindUnauthenticatedState(context, views, appWidgetId)
            } else {
                bindAuthenticatedState(context, views, prefs.cachedSummary, isUpdating)
                bindRefreshAction(context, views)
            }

            return views
        }

        private fun bindUnauthenticatedState(
            context: Context,
            views: RemoteViews,
            appWidgetId: Int
        ) {
            views.setViewVisibility(R.id.widget_content_authenticated, View.GONE)
            views.setViewVisibility(R.id.widget_content_unauthenticated, View.VISIBLE)
            views.setViewVisibility(R.id.widget_refresh_btn, View.GONE)
            views.setTextViewText(R.id.widget_last_updated, context.getString(R.string.widget_needs_login))

            applyTheme(
                context = context,
                views = views,
                theme = widgetThemeFor(WidgetSpendingStatus.NEUTRAL),
                status = WidgetSpendingStatus.NEUTRAL,
                spendingProgress = 0,
                showProgress = false,
            )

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
            cachedJson: String?,
            isUpdating: Boolean
        ) {
            views.setViewVisibility(R.id.widget_content_authenticated, View.VISIBLE)
            views.setViewVisibility(R.id.widget_content_unauthenticated, View.GONE)
            views.setViewVisibility(R.id.widget_refresh_btn, View.VISIBLE)

            var status = WidgetSpendingStatus.NEUTRAL
            var spendingProgress = 0
            var showProgress = false

            if (cachedJson != null) {
                try {
                    val data = WidgetDataJson.fromJson(cachedJson)
                    if (data != null) {
                        val metrics = bindCachedData(context, views, data, isUpdating)
                        status = metrics.status
                        spendingProgress = metrics.spendingProgress
                        showProgress = metrics.todaysBudget != null
                    } else {
                        bindEmptyAuthenticatedPlaceholders(context, views, isUpdating)
                    }
                } catch (e: Exception) {
                    e.printStackTrace()
                    bindEmptyAuthenticatedPlaceholders(context, views, isUpdating)
                }
            } else {
                bindEmptyAuthenticatedPlaceholders(context, views, isUpdating)
            }

            applyTheme(context, views, widgetThemeFor(status), status, spendingProgress, showProgress)

            val mainIntent = Intent(context, MainActivity::class.java)
            val mainPendingIntent = PendingIntent.getActivity(
                context,
                0,
                mainIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_container, mainPendingIntent)
        }

        private fun bindEmptyAuthenticatedPlaceholders(
            context: Context,
            views: RemoteViews,
            isUpdating: Boolean
        ) {
            views.setTextViewText(R.id.widget_net_worth, context.getString(R.string.widget_value_placeholder))
            views.setTextViewText(R.id.widget_today_expense, context.getString(R.string.widget_value_placeholder))
            views.setTextViewText(R.id.widget_daily_limit, context.getString(R.string.widget_set_limit_hint))
            views.setTextViewText(R.id.widget_progress_label, context.getString(R.string.widget_progress_placeholder))
            val state = resolveWidgetTimestampState(isUpdating = isUpdating, formattedTime = null)
            views.setTextViewText(
                R.id.widget_last_updated,
                context.getString(
                    if (state == WidgetTimestampState.Updating) R.string.widget_updating
                    else R.string.widget_updated_placeholder
                )
            )
        }

        private fun bindCachedData(
            context: Context,
            views: RemoteViews,
            data: WidgetData,
            isUpdating: Boolean
        ): DailyBudgetMetrics {
            views.setTextViewText(R.id.widget_net_worth, formatInr(data.netWorth))
            views.setTextViewText(R.id.widget_today_expense, formatInr(data.todayExpense))

            val metrics = evaluateDailyBudget(
                monthlyBudget = data.monthlyBudget,
                monthlyExpense = data.monthlyExpense,
                todayExpense = data.todayExpense
            )

            val limitAmount = metrics.todaysBudget
            val progressLabel = when (val label = progressLabelFor(metrics)) {
                WidgetProgressLabel.Unset -> context.getString(R.string.widget_no_budget_hint)
                is WidgetProgressLabel.Percentage ->
                    if (limitAmount != null && limitAmount > 0L) {
                        context.getString(R.string.widget_progress_label_format, label.percent, formatInr(limitAmount))
                    } else {
                        context.getString(R.string.widget_progress_over_plain)
                    }
                is WidgetProgressLabel.OverLimit ->
                    if (label.percent != null) {
                        context.getString(R.string.widget_progress_over_format, label.percent)
                    } else {
                        context.getString(R.string.widget_progress_over_plain)
                    }
            }
            views.setTextViewText(R.id.widget_progress_label, progressLabel)

            val paceSummary = when {
                limitAmount == null -> context.getString(R.string.widget_set_limit_hint)
                metrics.monthlyRemaining != null && metrics.monthlyRemaining < 0L ->
                    context.getString(R.string.widget_over_monthly, formatInr(-metrics.monthlyRemaining))
                limitAmount == 0L ->
                    context.getString(R.string.widget_at_monthly_limit)
                metrics.remainingToday != null && metrics.remainingToday < 0L ->
                    context.getString(R.string.widget_over_today, formatInr(-metrics.remainingToday))
                metrics.remainingToday != null ->
                    context.getString(R.string.widget_remaining_today, formatInr(metrics.remainingToday))
                else -> context.getString(R.string.widget_limit_unset)
            }
            views.setTextViewText(R.id.widget_daily_limit, paceSummary)

            val statusText = when (
                val state = resolveWidgetTimestampState(
                    isUpdating = isUpdating,
                    formattedTime = DateUtils.formatDateTime(
                        context,
                        data.timestamp,
                        DateUtils.FORMAT_SHOW_TIME
                    )
                )
            ) {
                WidgetTimestampState.Updating -> context.getString(R.string.widget_updating)
                WidgetTimestampState.Placeholder -> context.getString(R.string.widget_updated_placeholder)
                is WidgetTimestampState.UpdatedAt -> context.getString(R.string.widget_updated_at, state.formattedTime)
            }
            views.setTextViewText(R.id.widget_last_updated, statusText)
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
            context: Context,
            views: RemoteViews,
            theme: WidgetTheme,
            status: WidgetSpendingStatus,
            spendingProgress: Int,
            showProgress: Boolean
        ) {
            val isDark = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
                Configuration.UI_MODE_NIGHT_YES

            views.setTextViewText(R.id.widget_title, context.getString(theme.titleRes))
            views.setInt(R.id.widget_container, "setBackgroundResource", theme.backgroundRes)
            views.setInt(R.id.widget_refresh_icon, "setBackgroundResource", theme.refreshBackgroundRes)

            setThemedTextColor(views, R.id.widget_title, theme.titleColor, isDark)
            setThemedTextColor(views, R.id.widget_daily_limit, theme.limitColor, isDark)
            setThemedTextColor(views, R.id.widget_today_expense, theme.expenseColor, isDark)
            setThemedTextColor(views, R.id.widget_progress_label, theme.labelColor, isDark)
            setThemedImageTint(views, R.id.widget_refresh_icon, theme.refreshIconColor, isDark)

            views.setViewVisibility(R.id.widget_progress_slot, if (showProgress) View.VISIBLE else View.GONE)

            if (!showProgress) return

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

        private fun setThemedTextColor(
            views: RemoteViews,
            viewId: Int,
            color: WidgetColorPair,
            isDark: Boolean
        ) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                views.setColorInt(viewId, "setTextColor", color.light, color.dark)
            } else {
                views.setTextColor(viewId, color.resolve(isDark))
            }
        }

        private fun setThemedImageTint(
            views: RemoteViews,
            viewId: Int,
            color: WidgetColorPair,
            isDark: Boolean
        ) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                views.setColorInt(viewId, "setColorFilter", color.light, color.dark)
            } else {
                views.setInt(viewId, "setColorFilter", color.resolve(isDark))
            }
        }
    }
}
