package com.example.fincheck.widget

import com.example.fincheck.api.WidgetData
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.util.Calendar

class WidgetSpendingCalculatorTest {

    private fun fixedCalendar(year: Int, month: Int, day: Int): Calendar {
        return Calendar.getInstance().apply {
            set(Calendar.YEAR, year)
            set(Calendar.MONTH, month)
            set(Calendar.DAY_OF_MONTH, day)
        }
    }

    @Test
    fun `evaluateDailyBudget returns NEUTRAL when monthlyBudget is null or non-positive`() {
        val nullBudget = evaluateDailyBudget(null, 5000L, 1000L)
        assertNull(nullBudget.todaysBudget)
        assertEquals(0, nullBudget.spendingProgress)
        assertEquals(WidgetSpendingStatus.NEUTRAL, nullBudget.status)

        val zeroBudget = evaluateDailyBudget(0L, 5000L, 1000L)
        assertNull(zeroBudget.todaysBudget)
        assertEquals(0, zeroBudget.spendingProgress)
        assertEquals(WidgetSpendingStatus.NEUTRAL, zeroBudget.status)
    }

    @Test
    fun `evaluateDailyBudget classifies SAFE, WARNING, and DANGER accurately`() {
        // April has 30 days; on day 21 there are 10 days left.
        // Remaining budget before today: 10000 - (2000 - today) = 8000 -> daily limit 800.
        val cal = fixedCalendar(2026, Calendar.APRIL, 21)

        val safe = evaluateDailyBudget(
            monthlyBudget = 10_000L,
            monthlyExpense = 2_400L,
            todayExpense = 400L,
            calendar = cal
        )
        assertEquals(800L, safe.todaysBudget)
        assertEquals(50, safe.spendingProgress)
        assertEquals(WidgetSpendingStatus.SAFE, safe.status)

        val warning = evaluateDailyBudget(
            monthlyBudget = 10_000L,
            monthlyExpense = 2_600L,
            todayExpense = 600L,
            calendar = cal
        )
        assertEquals(800L, warning.todaysBudget)
        assertEquals(75, warning.spendingProgress)
        assertEquals(WidgetSpendingStatus.WARNING, warning.status)

        val danger = evaluateDailyBudget(
            monthlyBudget = 10_000L,
            monthlyExpense = 2_900L,
            todayExpense = 900L,
            calendar = cal
        )
        assertEquals(800L, danger.todaysBudget)
        assertEquals(100, danger.spendingProgress)
        assertEquals(WidgetSpendingStatus.DANGER, danger.status)
    }

    @Test
    fun `WidgetDataJson round-trips WidgetData cleanly`() {
        val original = WidgetData(
            netWorth = 123_456L,
            monthlyIncome = 50_000L,
            monthlyExpense = 12_000L,
            todayExpense = 450L,
            currency = "INR",
            timestamp = 1_700_000_000_000L,
            monthlyBudget = 30_000L
        )
        val json = WidgetDataJson.toJson(original)
        val decoded = WidgetDataJson.fromJson(json)
        assertEquals(original, decoded)
    }
}
