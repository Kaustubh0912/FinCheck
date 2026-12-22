package com.example.fincheck.widget

import androidx.annotation.ColorRes
import androidx.annotation.DrawableRes
import androidx.annotation.StringRes
import com.example.fincheck.R

enum class WidgetSpendingStatus {
    NEUTRAL,
    SAFE,
    WARNING,
    DANGER
}

internal data class WidgetColorPair(
    val light: Int,
    val dark: Int,
    @param:ColorRes val resId: Int,
) {
    fun resolve(isDark: Boolean): Int = if (isDark) dark else light
}

internal data class WidgetTheme(
    @param:StringRes val titleRes: Int,
    @param:DrawableRes val backgroundRes: Int,
    @param:DrawableRes val tileBackgroundRes: Int,
    @param:DrawableRes val refreshBackgroundRes: Int,
    val titleColor: WidgetColorPair,
    val limitColor: WidgetColorPair,
    val expenseColor: WidgetColorPair,
    val labelColor: WidgetColorPair,
    val refreshIconColor: WidgetColorPair,
)

internal const val COMPACT_WIDGET_MAX_HEIGHT_DP = 199

internal fun isCompactWidgetHeight(minHeightDp: Int): Boolean =
    minHeightDp in 1..COMPACT_WIDGET_MAX_HEIGHT_DP

internal fun effectiveWidgetHeightDp(
    minHeightDp: Int,
    maxHeightDp: Int,
    isPortrait: Boolean,
): Int = if (isPortrait && maxHeightDp > 0) maxHeightDp else minHeightDp

internal val WidgetInkColor = WidgetColorPair(
    light = 0xFF171715.toInt(),
    dark = 0xFFECE7DA.toInt(),
    resId = R.color.widget_ink,
)

internal val WidgetMutedColor = WidgetColorPair(
    light = 0xFF5D5B55.toInt(),
    dark = 0xFF9C9687.toInt(),
    resId = R.color.widget_muted,
)

internal fun widgetThemeFor(status: WidgetSpendingStatus): WidgetTheme {
    return when (status) {
        WidgetSpendingStatus.NEUTRAL -> WidgetTheme(
            titleRes = R.string.widget_title_neutral,
            backgroundRes = R.drawable.widget_background,
            tileBackgroundRes = R.drawable.widget_metric_background,
            refreshBackgroundRes = R.drawable.widget_refresh_background,
            titleColor = WidgetMutedColor,
            limitColor = WidgetInkColor,
            expenseColor = WidgetInkColor,
            labelColor = WidgetMutedColor,
            refreshIconColor = WidgetColorPair(
                light = 0xFF171715.toInt(),
                dark = 0xFFECE7DA.toInt(),
                resId = R.color.widget_refresh_icon_neutral,
            ),
        )

        WidgetSpendingStatus.SAFE -> WidgetTheme(
            titleRes = R.string.widget_title_safe,
            backgroundRes = R.drawable.widget_background_safe,
            tileBackgroundRes = R.drawable.widget_metric_background_safe,
            refreshBackgroundRes = R.drawable.widget_refresh_background_safe,
            titleColor = WidgetColorPair(
                light = 0xFF1F5C3D.toInt(),
                dark = 0xFF6FB893.toInt(),
                resId = R.color.widget_progress_fill_safe,
            ),
            limitColor = WidgetColorPair(
                light = 0xFF1F5C3D.toInt(),
                dark = 0xFF7CC9A1.toInt(),
                resId = R.color.widget_progress_fill_safe,
            ),
            expenseColor = WidgetInkColor,
            labelColor = WidgetMutedColor,
            refreshIconColor = WidgetColorPair(
                light = 0xFF1F5C3D.toInt(),
                dark = 0xFF9AD4B4.toInt(),
                resId = R.color.widget_refresh_icon_safe,
            ),
        )

        WidgetSpendingStatus.WARNING -> WidgetTheme(
            titleRes = R.string.widget_title_warning,
            backgroundRes = R.drawable.widget_background_warning,
            tileBackgroundRes = R.drawable.widget_metric_background_warning,
            refreshBackgroundRes = R.drawable.widget_refresh_background_warning,
            titleColor = WidgetColorPair(
                light = 0xFF8A5311.toInt(),
                dark = 0xFFE8B872.toInt(),
                resId = R.color.widget_progress_fill_warning,
            ),
            limitColor = WidgetColorPair(
                light = 0xFF7A4A10.toInt(),
                dark = 0xFFF0C684.toInt(),
                resId = R.color.widget_refresh_icon_warning,
            ),
            expenseColor = WidgetColorPair(
                light = 0xFF8A5311.toInt(),
                dark = 0xFFF2C07A.toInt(),
                resId = R.color.widget_refresh_icon_warning,
            ),
            labelColor = WidgetMutedColor,
            refreshIconColor = WidgetColorPair(
                light = 0xFF7A4A10.toInt(),
                dark = 0xFFF0C684.toInt(),
                resId = R.color.widget_refresh_icon_warning,
            ),
        )

        WidgetSpendingStatus.DANGER -> WidgetTheme(
            titleRes = R.string.widget_title_danger,
            backgroundRes = R.drawable.widget_background_danger,
            tileBackgroundRes = R.drawable.widget_metric_background_danger,
            refreshBackgroundRes = R.drawable.widget_refresh_background_danger,
            titleColor = WidgetColorPair(
                light = 0xFFA62E26.toInt(),
                dark = 0xFFF0998C.toInt(),
                resId = R.color.widget_progress_fill_danger,
            ),
            limitColor = WidgetColorPair(
                light = 0xFF7F241E.toInt(),
                dark = 0xFFF3ABA0.toInt(),
                resId = R.color.widget_refresh_icon_danger,
            ),
            expenseColor = WidgetColorPair(
                light = 0xFFA62E26.toInt(),
                dark = 0xFFF08A7B.toInt(),
                resId = R.color.widget_progress_fill_danger,
            ),
            labelColor = WidgetMutedColor,
            refreshIconColor = WidgetColorPair(
                light = 0xFF992922.toInt(),
                dark = 0xFFF3ABA0.toInt(),
                resId = R.color.widget_refresh_icon_danger,
            ),
        )
    }
}
