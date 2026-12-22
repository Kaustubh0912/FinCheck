package com.example.fincheck.widget

import com.example.fincheck.api.WidgetData
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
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
        assertEquals(0, nullBudget.rawSpendingPercent)
        assertEquals(WidgetSpendingStatus.NEUTRAL, nullBudget.status)
        assertEquals(WidgetProgressLabel.Unset, progressLabelFor(nullBudget))

        val zeroBudget = evaluateDailyBudget(0L, 5000L, 1000L)
        assertNull(zeroBudget.todaysBudget)
        assertEquals(0, zeroBudget.spendingProgress)
        assertEquals(0, zeroBudget.rawSpendingPercent)
        assertEquals(WidgetSpendingStatus.NEUTRAL, zeroBudget.status)
        assertEquals(WidgetProgressLabel.Unset, progressLabelFor(zeroBudget))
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
        assertEquals(400L, safe.remainingToday)
        assertEquals(7_600L, safe.monthlyRemaining)
        assertEquals(50, safe.spendingProgress)
        assertEquals(50, safe.rawSpendingPercent)
        assertEquals(WidgetSpendingStatus.SAFE, safe.status)
        assertEquals(WidgetProgressLabel.Percentage(50), progressLabelFor(safe))

        val warning = evaluateDailyBudget(
            monthlyBudget = 10_000L,
            monthlyExpense = 2_600L,
            todayExpense = 600L,
            calendar = cal
        )
        assertEquals(800L, warning.todaysBudget)
        assertEquals(75, warning.spendingProgress)
        assertEquals(75, warning.rawSpendingPercent)
        assertEquals(WidgetSpendingStatus.WARNING, warning.status)
        assertEquals(WidgetProgressLabel.Percentage(75), progressLabelFor(warning))

        val danger = evaluateDailyBudget(
            monthlyBudget = 10_000L,
            monthlyExpense = 2_900L,
            todayExpense = 900L,
            calendar = cal
        )
        assertEquals(800L, danger.todaysBudget)
        assertEquals(-100L, danger.remainingToday)
        assertEquals(7_100L, danger.monthlyRemaining)
        assertEquals(100, danger.spendingProgress)
        assertEquals(112, danger.rawSpendingPercent)
        assertEquals(WidgetSpendingStatus.DANGER, danger.status)
        assertEquals(WidgetProgressLabel.OverLimit(112), progressLabelFor(danger))
    }

    @Test
    fun `evaluateDailyBudget handles exhausted and prior-day overrun monthly budgets`() {
        val cal = fixedCalendar(2026, Calendar.APRIL, 21)
        val exhaustedTodaySpend = evaluateDailyBudget(
            monthlyBudget = 5_000L,
            monthlyExpense = 6_000L,
            todayExpense = 500L,
            calendar = cal
        )
        assertEquals(0L, exhaustedTodaySpend.todaysBudget)
        assertEquals(100, exhaustedTodaySpend.spendingProgress)
        assertEquals(WidgetSpendingStatus.DANGER, exhaustedTodaySpend.status)
        assertEquals(WidgetProgressLabel.OverLimit(null), progressLabelFor(exhaustedTodaySpend))

        // Prior days already exceeded the monthly budget even though todayExpense == 0
        val priorMonthOverrun = evaluateDailyBudget(
            monthlyBudget = 10_000L,
            monthlyExpense = 12_000L,
            todayExpense = 0L,
            calendar = cal
        )
        assertEquals(0L, priorMonthOverrun.todaysBudget)
        assertEquals(100, priorMonthOverrun.spendingProgress)
        assertEquals(WidgetSpendingStatus.DANGER, priorMonthOverrun.status)
        assertEquals(WidgetProgressLabel.OverLimit(null), progressLabelFor(priorMonthOverrun))

        // Exactly at monthly budget with 0 spent today should warn instead of claiming "On track"
        val exactLimitZeroToday = evaluateDailyBudget(
            monthlyBudget = 10_000L,
            monthlyExpense = 10_000L,
            todayExpense = 0L,
            calendar = cal
        )
        assertEquals(0L, exactLimitZeroToday.todaysBudget)
        assertEquals(100, exactLimitZeroToday.spendingProgress)
        assertEquals(WidgetSpendingStatus.WARNING, exactLimitZeroToday.status)
    }

    @Test
    fun `formatInr formats Indian grouping, optional paise, zero, negatives, and Long MIN_VALUE`() {
        assertEquals("₹0", formatInr(0L))
        assertEquals("₹0.05", formatInr(5L))
        assertEquals("₹999", formatInr(99_900L))
        assertEquals("₹1,000", formatInr(100_000L))
        assertEquals("₹1,24,500", formatInr(12_450_000L))
        assertEquals("₹1,24,500.50", formatInr(12_450_050L))
        assertEquals("₹1,23,45,67,890", formatInr(123_456_789_000L))
        assertEquals("-₹450", formatInr(-45_000L))
        assertEquals("-₹1,24,500.50", formatInr(-12_450_050L))
        assertEquals("-₹92,23,37,20,36,85,47,758.08", formatInr(Long.MIN_VALUE))
    }

    @Test
    fun `isCompactWidgetHeight switches cleanly at compact threshold`() {
        assertFalse(isCompactWidgetHeight(0))
        assertTrue(isCompactWidgetHeight(110))
        assertTrue(isCompactWidgetHeight(139))
        assertTrue(isCompactWidgetHeight(140))
        assertTrue(isCompactWidgetHeight(155))
        assertTrue(isCompactWidgetHeight(156))
        assertTrue(isCompactWidgetHeight(174))
        assertTrue(isCompactWidgetHeight(199))
        assertFalse(isCompactWidgetHeight(200))
        assertFalse(isCompactWidgetHeight(220))

        // Portrait uses maxHeightDp so a tall 4x2 cell doesn't drop into compact mode
        assertEquals(228, effectiveWidgetHeightDp(minHeightDp = 152, maxHeightDp = 228, isPortrait = true))
        assertEquals(152, effectiveWidgetHeightDp(minHeightDp = 152, maxHeightDp = 228, isPortrait = false))
        assertEquals(152, effectiveWidgetHeightDp(minHeightDp = 152, maxHeightDp = 0, isPortrait = true))
    }

    @Test
    fun `refresh error classification and timestamp transitions preserve cached state`() {
        assertEquals(RefreshErrorAction.CLEAR_AUTH_AND_BROADCAST, classifyRefreshFailure(401))
        assertEquals(RefreshErrorAction.BROADCAST_AND_RETRY, classifyRefreshFailure(500))
        assertEquals(RefreshErrorAction.BROADCAST_AND_RETRY, classifyRefreshFailure(null))

        assertEquals(
            WidgetTimestampState.Updating,
            resolveWidgetTimestampState(isUpdating = true, formattedTime = "9:41 AM")
        )
        assertEquals(
            WidgetTimestampState.UpdatedAt("9:41 AM"),
            resolveWidgetTimestampState(isUpdating = false, formattedTime = "9:41 AM")
        )
        assertEquals(
            WidgetTimestampState.Placeholder,
            resolveWidgetTimestampState(isUpdating = false, formattedTime = null)
        )
    }

    @Test
    fun `widgetThemeFor provides distinct light and dark colors per status`() {
        val statuses = WidgetSpendingStatus.entries
        assertEquals(4, statuses.map { widgetThemeFor(it).backgroundRes }.toSet().size)
        for (status in statuses) {
            val theme = widgetThemeFor(status)
            assertNotEquals(theme.titleColor.light, theme.titleColor.dark)
            assertNotEquals(theme.limitColor.light, theme.limitColor.dark)
            assertNotEquals(theme.refreshIconColor.light, theme.refreshIconColor.dark)
        }
    }

    @Test
    fun `WidgetDataJson round-trips WidgetData and defaults missing currency to INR`() {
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

        val legacyJson = """{"netWorth":50000,"monthlyIncome":10000,"monthlyExpense":2000,"todayExpense":300,"timestamp":1700000000000}"""
        val legacyDecoded = WidgetDataJson.fromJson(legacyJson)
        assertEquals("INR", legacyDecoded?.currency)
    }
}
