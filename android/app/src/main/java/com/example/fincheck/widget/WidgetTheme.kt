package com.example.fincheck.widget

import com.example.fincheck.R

enum class WidgetSpendingStatus {
    NEUTRAL,
    SAFE,
    WARNING,
    DANGER
}

data class WidgetTheme(
    val titleText: String,
    val titleColor: Int,
    val backgroundRes: Int,
    val tileBackgroundRes: Int,
    val refreshBackgroundRes: Int,
    val limitColor: Int,
    val expenseColor: Int,
    val labelColor: Int,
)

internal fun widgetThemeFor(status: WidgetSpendingStatus): WidgetTheme {
    return when (status) {
        WidgetSpendingStatus.NEUTRAL -> WidgetTheme(
            titleText = "FINCHECK  ·  TODAY",
            titleColor = 0xFFA0B0A4.toInt(),
            backgroundRes = R.drawable.widget_background,
            tileBackgroundRes = R.drawable.widget_metric_background,
            refreshBackgroundRes = R.drawable.widget_refresh_background,
            limitColor = 0xFFA9E0B3.toInt(),
            expenseColor = 0xFFF5F3EA.toInt(),
            labelColor = 0xFF82978A.toInt()
        )
        WidgetSpendingStatus.SAFE -> WidgetTheme(
            titleText = "FINCHECK  ·  ON TRACK",
            titleColor = 0xFFB7D0BE.toInt(),
            backgroundRes = R.drawable.widget_background,
            tileBackgroundRes = R.drawable.widget_metric_background,
            refreshBackgroundRes = R.drawable.widget_refresh_background,
            limitColor = 0xFFA9E0B3.toInt(),
            expenseColor = 0xFFF5F3EA.toInt(),
            labelColor = 0xFF82978A.toInt()
        )
        WidgetSpendingStatus.WARNING -> WidgetTheme(
            titleText = "FINCHECK  ·  NEARING LIMIT",
            titleColor = 0xFFE6C49C.toInt(),
            backgroundRes = R.drawable.widget_background_warning,
            tileBackgroundRes = R.drawable.widget_metric_background_warning,
            refreshBackgroundRes = R.drawable.widget_refresh_background_warning,
            limitColor = 0xFFF7D399.toInt(),
            expenseColor = 0xFFFFC4A3.toInt(),
            labelColor = 0xFFA88C72.toInt()
        )
        WidgetSpendingStatus.DANGER -> WidgetTheme(
            titleText = "FINCHECK  ·  OVER LIMIT",
            titleColor = 0xFFF3AFA6.toInt(),
            backgroundRes = R.drawable.widget_background_danger,
            tileBackgroundRes = R.drawable.widget_metric_background_danger,
            refreshBackgroundRes = R.drawable.widget_refresh_background_danger,
            limitColor = 0xFFF5B4A8.toInt(),
            expenseColor = 0xFFFF7E6B.toInt(),
            labelColor = 0xFFA87570.toInt()
        )
    }
}
