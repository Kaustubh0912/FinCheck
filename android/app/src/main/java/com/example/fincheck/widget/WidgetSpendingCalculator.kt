package com.example.fincheck.widget

import com.example.fincheck.api.WidgetData
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import java.util.Calendar

internal data class DailyBudgetMetrics(
    val todaysBudget: Long?,
    val remainingToday: Long?,
    val monthlyRemaining: Long?,
    val spendingProgress: Int,
    val rawSpendingPercent: Int,
    val status: WidgetSpendingStatus,
)

internal sealed interface WidgetProgressLabel {
    data object Unset : WidgetProgressLabel
    data class Percentage(val percent: Int) : WidgetProgressLabel
    data class OverLimit(val percent: Int?) : WidgetProgressLabel
}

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
            remainingToday = null,
            monthlyRemaining = null,
            spendingProgress = 0,
            rawSpendingPercent = 0,
            status = WidgetSpendingStatus.NEUTRAL,
        )
    }

    val totalDays = calendar.getActualMaximum(Calendar.DAY_OF_MONTH)
    val currentDay = calendar.get(Calendar.DAY_OF_MONTH)
    val daysLeft = (totalDays - currentDay + 1).coerceAtLeast(1)

    val monthExpenseBeforeToday = maxOf(0L, monthlyExpense - todayExpense)
    val todaysBudget = maxOf(0L, (monthlyBudget - monthExpenseBeforeToday) / daysLeft)
    val monthlyBudgetExceeded = monthlyExpense > monthlyBudget
    val monthlyBudgetExhausted = monthExpenseBeforeToday >= monthlyBudget

    val rawPercent = when {
        todaysBudget > 0L -> ((todayExpense.toDouble() / todaysBudget) * 100).toInt().coerceAtLeast(0)
        todayExpense > 0L || monthlyBudgetExhausted -> 100
        else -> 0
    }
    val spendingProgress = rawPercent.coerceIn(0, 100)

    val status = when {
        monthlyBudgetExceeded -> WidgetSpendingStatus.DANGER
        todaysBudget <= 0L && todayExpense > 0L -> WidgetSpendingStatus.DANGER
        todaysBudget > 0L && todayExpense > todaysBudget -> WidgetSpendingStatus.DANGER
        monthlyBudgetExhausted -> WidgetSpendingStatus.WARNING
        todaysBudget > 0L && todayExpense.toDouble() >= (todaysBudget * 0.75) && todayExpense > 0L -> WidgetSpendingStatus.WARNING
        else -> WidgetSpendingStatus.SAFE
    }

    return DailyBudgetMetrics(
        todaysBudget = todaysBudget,
        remainingToday = todaysBudget - todayExpense,
        monthlyRemaining = monthlyBudget - monthlyExpense,
        spendingProgress = spendingProgress,
        rawSpendingPercent = rawPercent,
        status = status,
    )
}

internal fun progressLabelFor(metrics: DailyBudgetMetrics): WidgetProgressLabel {
    val budget = metrics.todaysBudget ?: return WidgetProgressLabel.Unset
    return when {
        metrics.status == WidgetSpendingStatus.DANGER -> {
            if (budget > 0L) {
                WidgetProgressLabel.OverLimit(metrics.rawSpendingPercent)
            } else {
                WidgetProgressLabel.OverLimit(null)
            }
        }
        else -> WidgetProgressLabel.Percentage(metrics.rawSpendingPercent)
    }
}

internal enum class RefreshErrorAction {
    CLEAR_AUTH_AND_BROADCAST,
    BROADCAST_AND_RETRY,
}

internal fun classifyRefreshFailure(httpStatusCode: Int?): RefreshErrorAction {
    return if (httpStatusCode == 401) {
        RefreshErrorAction.CLEAR_AUTH_AND_BROADCAST
    } else {
        RefreshErrorAction.BROADCAST_AND_RETRY
    }
}

internal sealed interface WidgetTimestampState {
    data object Updating : WidgetTimestampState
    data object Placeholder : WidgetTimestampState
    data class UpdatedAt(val formattedTime: String) : WidgetTimestampState
}

internal fun resolveWidgetTimestampState(
    isUpdating: Boolean,
    formattedTime: String?,
): WidgetTimestampState {
    return when {
        isUpdating -> WidgetTimestampState.Updating
        !formattedTime.isNullOrBlank() -> WidgetTimestampState.UpdatedAt(formattedTime)
        else -> WidgetTimestampState.Placeholder
    }
}

internal fun formatInr(minorUnits: Long): String {
    val negative = minorUnits < 0L
    // Divide/modulo before negating so Long.MIN_VALUE formats accurately without overflow
    val whole = if (negative) -(minorUnits / 100L) else minorUnits / 100L
    val paise = if (negative) -(minorUnits % 100L) else minorUnits % 100L
    val groupedWhole = formatIndianInteger(whole)
    val sign = if (negative) "-" else ""
    return if (paise == 0L) {
        "${sign}₹$groupedWhole"
    } else {
        "${sign}₹$groupedWhole.${paise.toString().padStart(2, '0')}"
    }
}

private fun formatIndianInteger(value: Long): String {
    val digits = value.toString()
    if (digits.length <= 3) return digits
    val lastThree = digits.takeLast(3)
    val prefix = digits.dropLast(3)
    val groupedPrefix = buildString {
        var count = 0
        for (i in prefix.length - 1 downTo 0) {
            append(prefix[i])
            count++
            if (count % 2 == 0 && i > 0) append(',')
        }
    }.reversed()
    return "$groupedPrefix,$lastThree"
}
