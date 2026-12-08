import { describe, expect, it } from "vitest";
import { accountTypeIcon, ICON_CHOICES, resolveIcon } from "./icons";

describe("icon helpers", () => {
  it("resolves current slugs, legacy emoji, and unknown values", () => {
    expect(resolveIcon("wallet").iconName).toBe("wallet");
    expect(resolveIcon("🏦").iconName).toBe("building-columns");
    expect(resolveIcon("📊").iconName).toBe("chart-line");
    expect(resolveIcon(undefined).iconName).toBe("tag");
    expect(resolveIcon("not-an-icon").iconName).toBe("tag");
  });

  it("maps every account type and falls back to wallet for unknown types", () => {
    expect(accountTypeIcon("bank")).toBe("bank");
    expect(accountTypeIcon("cash")).toBe("cash");
    expect(accountTypeIcon("card")).toBe("card");
    expect(accountTypeIcon("wallet")).toBe("wallet");
    expect(accountTypeIcon("investment")).toBe("invest");
    expect(accountTypeIcon("savings")).toBe("piggy");
    expect(accountTypeIcon("other")).toBe("box");
    expect(accountTypeIcon("unknown")).toBe("wallet");
    expect(ICON_CHOICES).toContain("wallet");
  });
});
