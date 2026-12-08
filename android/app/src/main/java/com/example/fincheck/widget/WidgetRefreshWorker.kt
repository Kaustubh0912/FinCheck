package com.example.fincheck.widget

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.example.fincheck.api.FinCheckApi
import com.example.fincheck.api.WidgetData
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

class WidgetRefreshWorker(
    private val context: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(context, workerParams) {

    override suspend fun doWork(): Result {
        val prefs = WidgetPrefs(context)
        if (prefs.jwtToken == null) {
            return Result.failure()
        }

        return try {
            val api = FinCheckApi.create(prefs)
            
            // Get month date strings
            val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.US)
            val cal = Calendar.getInstance()
            cal.set(Calendar.DAY_OF_MONTH, 1)
            val monthStartStr = sdf.format(cal.time)
            cal.set(Calendar.DAY_OF_MONTH, cal.getActualMaximum(Calendar.DAY_OF_MONTH))
            val monthEndStr = sdf.format(cal.time)

            val todayMidnight = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
                timeZone = TimeZone.getTimeZone("UTC")
            }.format(Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, 0)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }.time)

            // Fetch monthly summary for netWorth, income, expense
            val monthlySummary = api.getSummary(monthStartStr, monthEndStr, todayMidnight)
            val me = api.getMe()
            
            val widgetData = WidgetData(
                netWorth = monthlySummary.netWorth,
                monthlyIncome = monthlySummary.income,
                monthlyExpense = monthlySummary.expense,
                todayExpense = monthlySummary.todayExpense,
                currency = prefs.currency,
                timestamp = System.currentTimeMillis(),
                monthlyBudget = me.user.monthlyBudget
            )

            prefs.cachedSummary = WidgetDataJson.toJson(widgetData)
            prefs.lastUpdated = widgetData.timestamp

            // Notify widget to update
            FinCheckWidget.sendUpdateBroadcast(context)

            Result.success()
        } catch (e: Exception) {
            e.printStackTrace()
            // If it's a 401 error, we might want to clear auth and update widget to show "Login again"
            if (e is retrofit2.HttpException && e.code() == 401) {
                prefs.clearAuth()
                FinCheckWidget.sendUpdateBroadcast(context)
                return Result.failure()
            }
            // Keep cached data if network error
            Result.retry()
        }
    }
}
