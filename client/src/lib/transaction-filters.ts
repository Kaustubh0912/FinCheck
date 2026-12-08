export type DatePreset = "all" | "this_month" | "last_30_days" | "this_year" | "custom";

export function getPresetRange(
  preset: DatePreset,
  now = new Date()
): { from?: string; to?: string } {
  if (preset === "this_month") {
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const to = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return { from: from.toISOString(), to: to.toISOString() };
  }
  if (preset === "last_30_days") {
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
    const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { from: from.toISOString(), to: to.toISOString() };
  }
  if (preset === "this_year") {
    const from = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    const to = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
    return { from: from.toISOString(), to: to.toISOString() };
  }
  return {};
}

export function detectDatePreset(
  fromStr: string,
  toStr: string,
  now = new Date()
): DatePreset {
  if (!fromStr && !toStr) return "all";
  const fromD = new Date(fromStr);
  const toD = new Date(toStr);
  if (isNaN(fromD.getTime()) || isNaN(toD.getTime())) return "custom";

  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const endMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  if (
    Math.abs(fromD.getTime() - startMonth.getTime()) < 5000 &&
    Math.abs(toD.getTime() - endMonth.getTime()) < 5000
  ) {
    return "this_month";
  }

  const startYear = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  const endYear = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
  if (
    Math.abs(fromD.getTime() - startYear.getTime()) < 5000 &&
    Math.abs(toD.getTime() - endYear.getTime()) < 5000
  ) {
    return "this_year";
  }

  const start30 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
  const end30 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  if (
    Math.abs(fromD.getTime() - start30.getTime()) < 5000 &&
    Math.abs(toD.getTime() - end30.getTime()) < 5000
  ) {
    return "last_30_days";
  }

  return "custom";
}
