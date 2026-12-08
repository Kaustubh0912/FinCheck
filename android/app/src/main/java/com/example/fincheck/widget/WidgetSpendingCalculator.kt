package com.example.fincheck.widget

import com.example.fincheck.api.WidgetData
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import java.text.NumberFormat
import java.util.Calendar
import java.util.Currency
import java.util.Locale

internal data class DailyBudgetMetrics(
    val todaysBudget: Long?,
    val spendingProgress: Int,
    val status: WidgetSpendingStatus,
)

internal object WidgetDataJson {
    private val moshi: Moshi by lazy {
        Moshi.Builder().add(KotlinJsonAdapterFactory()).build()
    }

    private val adapter by lazy {
        moshi.adapter(WidgetData::class.java)
    }

    fun fromJson(json: String): WidgetData? = adapter.fromJson(json)

    fun toJson(data: WidgetData): String = adapter.toJson(data)
}

internal fun evaluateDailyBudget(
    monthlyBudget: Long?,
    monthlyExpense: Long,
    todayExpense: Long,
    calendar: Calendar = Calendar.getInstance(),
): DailyBudgetMetrics {
    if (monthlyBudget == null || monthlyBudget <= 0L) {
        return DailyBudgetMetrics(
            todaysBudget = null,
            spendingProgress = 0,
            status = WidgetSpendingStatus.NEUTRAL,
        )
    }

    val totalDays = calendar.getActualMaximum(Calendar.DAY_OF_MONTH)
    val currentDay = calendar.get(Calendar.DAY_OF_MONTH)
    val daysLeft = (totalDays - currentDay + 1).coerceAtLeast(1)

    val monthExpenseBeforeToday = maxOf(0L, monthlyExpense - todayExpense)
    val todaysBudget = maxOf(0L, (monthlyBudget - monthExpenseBeforeToday) / daysLeft)

    val spendingProgress = when {
        todaysBudget > 0L -> ((todayExpense.toDouble() / todaysBudget) * 100).toInt().coerceIn(0, 100)
        todayExpense > 0L -> 100
        else -> 0
    }

    val status = when {
        todaysBudget <= 0L && todayExpense > 0L -> WidgetSpendingStatus.DANGER
        todaysBudget > 0L && todayExpense > todaysBudget -> WidgetSpendingStatus.DANGER
        todaysBudget > 0L && todayExpense.toDouble() >= (todaysBudget * 0.75) && todayExpense > 0L -> WidgetSpendingStatus.WARNING
        else -> WidgetSpendingStatus.SAFE
    }

    return DailyBudgetMetrics(
        todaysBudget = todaysBudget,
        spendingProgress = spendingProgress,
        status = status,
    )
}

internal fun createCurrencyFormatter(
    currencyCode: String,
    locale: Locale = Locale.getDefault(),
): NumberFormat {
    val format = NumberFormat.getCurrencyInstance(locale)
    try {
        format.currency = Currency.getInstance(currencyCode)
    } catch (_: Exception) {
        // Fallback to user locale currency
    }
    return format
}
