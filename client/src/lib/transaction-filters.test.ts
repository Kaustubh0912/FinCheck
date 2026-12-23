import { describe, expect, it } from "vitest";
import { detectDatePreset, getPresetRange } from "./transaction-filters";

const now = new Date(2026, 11, 23, 12, 0, 0, 0);

describe("transaction-filters", () => {
  it("computes and detects all date presets accurately", () => {
    expect(getPresetRange("all", now)).toEqual({});
    expect(detectDatePreset("", "", now)).toBe("all");

    const thisMonth = getPresetRange("this_month", now);
    expect(detectDatePreset(thisMonth.from!, thisMonth.to!, now)).toBe("this_month");

    const last30 = getPresetRange("last_30_days", now);
    expect(detectDatePreset(last30.from!, last30.to!, now)).toBe("last_30_days");

    const thisYear = getPresetRange("this_year", now);
    expect(detectDatePreset(thisYear.from!, thisYear.to!, now)).toBe("this_year");

    expect(detectDatePreset("not-a-date", "2026-12-23T00:00:00.000Z", now)).toBe("custom");
    expect(
      detectDatePreset("2026-10-01T00:00:00.000Z", "2026-10-15T23:59:59.999Z", now)
    ).toBe("custom");
  });
});
