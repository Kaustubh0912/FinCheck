import { describe, expect, it, vi } from "vitest";
import type { Account, Category } from "../../lib/types";
import {
  buildCommandSections,
  dayRangeIso,
  parseQuickEntry,
  scoreCommand,
  type CommandItem,
} from "./commandItems";

const accounts: Account[] = [
  {
    id: "acc-hdfc",
    name: "HDFC Savings",
    type: "bank",
    openingBalance: 100_000,
    goalTarget: null,
    color: "teal",
    icon: "bank",
    archived: false,
    createdAt: "",
    balance: 125_000,
    order: 1,
  },
  {
    id: "acc-cash",
    name: "Wallet Cash",
    type: "cash",
    openingBalance: 0,
    goalTarget: null,
    color: "green",
    icon: "cash",
    archived: false,
    createdAt: "",
    balance: 50_000,
    order: 0,
  },
  {
    id: "acc-goal",
    name: "Trip Fund",
    type: "savings",
    openingBalance: 0,
    goalTarget: 500_000,
    color: "sky",
    icon: "piggy",
    archived: false,
    createdAt: "",
    balance: 200_000,
    order: 2,
  },
  {
    id: "acc-old",
    name: "Old Card",
    type: "card",
    openingBalance: 0,
    goalTarget: null,
    color: "slate",
    icon: "card",
    archived: true,
    createdAt: "",
    balance: 0,
    order: 3,
  },
];

const categories: Category[] = [
  { id: "cat-food", name: "Food", kind: "expense", color: "orange", icon: "utensils" },
  { id: "cat-food-dining", name: "Food & Dining", kind: "expense", color: "red", icon: "utensils" },
  { id: "cat-salary", name: "Salary", kind: "income", color: "green", icon: "briefcase" },
];

const fixedNow = new Date(2026, 11, 23, 21, 30, 0, 0);

describe("parseQuickEntry", () => {
  it("parses expense amounts with Indian grouping, symbols, and trailing notes", () => {
    expect(parseQuickEntry("250 lunch", categories, fixedNow)).toEqual({
      type: "expense",
      amount: "250",
      note: "lunch",
      categoryId: "cat-food-dining",
      categoryName: "Food & Dining",
      categoryReason: "keyword",
    });
    expect(parseQuickEntry("₹1,25,000.50 rent", categories, fixedNow)).toEqual({
      type: "expense",
      amount: "125000.50",
      note: "rent",
    });
    expect(parseQuickEntry("Rs. 80 coffee", categories, fixedNow)).toEqual({
      type: "expense",
      amount: "80",
      note: "coffee",
      categoryId: "cat-food-dining",
      categoryName: "Food & Dining",
      categoryReason: "keyword",
    });
  });

  it("parses income entries, note-first syntax, and matches real categories", () => {
    expect(parseQuickEntry("+5000 salary", categories, fixedNow)).toEqual({
      type: "income",
      amount: "5000",
      note: "salary",
      categoryId: "cat-salary",
      categoryName: "Salary",
      categoryReason: "exact",
    });
    expect(parseQuickEntry("Food & Dining 640", categories, fixedNow)).toEqual({
      type: "expense",
      amount: "640",
      note: "Food & Dining",
      categoryId: "cat-food-dining",
      categoryName: "Food & Dining",
      categoryReason: "exact",
    });
    expect(parseQuickEntry("team food 450", categories, fixedNow)).toEqual({
      type: "expense",
      amount: "450",
      note: "team food",
      categoryId: "cat-food",
      categoryName: "Food",
      categoryReason: "exact",
    });
    expect(parseQuickEntry("250 swiggy", categories, fixedNow)).toEqual({
      type: "expense",
      amount: "250",
      note: "swiggy",
      categoryId: "cat-food-dining",
      categoryName: "Food & Dining",
      categoryReason: "keyword",
    });
  });

  it("supports yesterday and today date keywords for EOD catch-up", () => {
    expect(parseQuickEntry("250 dinner yesterday", categories, fixedNow)).toEqual({
      type: "expense",
      amount: "250",
      note: "dinner",
      date: "2026-12-22",
      isYesterday: true,
      categoryId: "cat-food-dining",
      categoryName: "Food & Dining",
      categoryReason: "keyword",
    });
    expect(parseQuickEntry("yesterday 120 auto", categories, fixedNow)).toEqual({
      type: "expense",
      amount: "120",
      note: "auto",
      date: "2026-12-22",
      isYesterday: true,
    });
    expect(parseQuickEntry("90 chai today", categories, fixedNow)).toEqual({
      type: "expense",
      amount: "90",
      note: "chai",
      date: "2026-12-23",
      categoryId: "cat-food-dining",
      categoryName: "Food & Dining",
      categoryReason: "keyword",
    });
  });

  it("returns null for non-numeric queries, zero amounts, excess decimals, and alt shortcuts", () => {
    expect(parseQuickEntry("", categories, fixedNow)).toBeNull();
    expect(parseQuickEntry("budget", categories, fixedNow)).toBeNull();
    expect(parseQuickEntry("0 lunch", categories, fixedNow)).toBeNull();
    expect(parseQuickEntry("250.123 lunch", categories, fixedNow)).toBeNull();
    expect(parseQuickEntry("alt 1", categories, fixedNow)).toBeNull();
  });
});

describe("dayRangeIso", () => {
  it("returns local start and end boundaries for the offset day", () => {
    const yesterday = dayRangeIso(-1, fixedNow);
    const from = new Date(yesterday.from);
    const to = new Date(yesterday.to);
    expect(from.getDate()).toBe(22);
    expect(from.getHours()).toBe(0);
    expect(to.getDate()).toBe(22);
    expect(to.getHours()).toBe(23);
    expect(to.getMinutes()).toBe(59);
  });
});

describe("scoreCommand", () => {
  const sampleItem: CommandItem = {
    id: "nav-budget",
    label: "Budget",
    subtitle: "Daily allowance & affordability",
    group: "Navigate",
    icon: "invest",
    keywords: ["monthly", "pace", "limit"],
    run: vi.fn(),
  };

  it("ranks exact and prefix matches higher than keyword and subsequence matches", () => {
    expect(scoreCommand(sampleItem, "budget")).toBeGreaterThan(scoreCommand(sampleItem, "bud"));
    expect(scoreCommand(sampleItem, "bud")).toBeGreaterThan(scoreCommand(sampleItem, "monthly"));
    expect(scoreCommand(sampleItem, "monthly")).toBeGreaterThan(scoreCommand(sampleItem, "bgt"));
    expect(scoreCommand(sampleItem, "budget nope")).toBe(0);
  });
});

describe("buildCommandSections", () => {
  function setup(query: string, theme: "light" | "dark" = "light") {
    const navigate = vi.fn();
    const openAdd = vi.fn();
    const toggleTheme = vi.fn();
    const openShortcuts = vi.fn();
    const sections = buildCommandSections({
      query,
      accounts,
      categories,
      theme,
      navigate,
      openAdd,
      toggleTheme,
      openShortcuts,
      now: fixedNow,
    });
    return { sections, items: sections.flatMap((s) => s.items), navigate, openAdd, toggleTheme, openShortcuts };
  }

  it("orders default sections cleanly with active accounts before archived", () => {
    const { sections, items } = setup("");
    expect(sections.map((s) => s.group)).toEqual([
      "Quick Entry",
      "Navigate",
      "Activity",
      "Accounts",
      "Preferences",
      "Categories",
    ]);

    const accountSection = sections.find((s) => s.group === "Accounts")!;
    expect(accountSection.items.map((a) => a.label)).toEqual([
      "Wallet Cash",
      "HDFC Savings",
      "Trip Fund",
      "Old Card",
    ]);
    expect(accountSection.items[1].trailingText).toBe("₹1,250");
    expect(items.find((i) => i.id === "pref-theme")?.label).toBe("Switch to dark mode");
  });

  it("pins parsed quick-entry first and opens AddTransactionSheet pre-filled without mutating", () => {
    const { items, openAdd } = setup("250 food yesterday");
    expect(items[0].id).toBe("quick-entry-draft");
    expect(items[0].label).toBe("Add expense: ₹250");
    expect(items[0].subtitle).toContain("Yesterday");

    items[0].run();
    expect(openAdd).toHaveBeenCalledWith({
      type: "expense",
      amount: "250",
      note: "food",
      categoryId: "cat-food",
      date: "2026-12-22",
    });
  });

  it("surfaces account-scoped quick entry when searching an active non-savings account", () => {
    const { items, openAdd, navigate } = setup("hdfc");
    const spendFromHdfc = items.find((i) => i.id === "account-spend-acc-hdfc");
    expect(spendFromHdfc).toBeDefined();
    spendFromHdfc!.run();
    expect(openAdd).toHaveBeenCalledWith({ type: "expense", fromAccountId: "acc-hdfc" });

    const filterHdfc = items.find((i) => i.id === "account-filter-acc-hdfc");
    filterHdfc!.run();
    expect(navigate).toHaveBeenCalledWith("/transactions?accountId=acc-hdfc");

    expect(items.find((i) => i.id === "account-spend-acc-goal")).toBeUndefined();
    expect(items.find((i) => i.id === "account-spend-acc-old")).toBeUndefined();
  });

  it("appends Search Activity fallback and wires activity/preference actions", () => {
    const { items, navigate } = setup("swiggy", "dark");
    expect(items.find((i) => i.id === "pref-theme")).toBeUndefined();

    const fallback = items.find((i) => i.id === "search-activity-query");
    expect(fallback?.label).toBe("Search Activity for “swiggy”");
    fallback!.run();
    expect(navigate).toHaveBeenCalledWith("/transactions?q=swiggy");

    const allDefault = setup("", "dark");
    expect(allDefault.items.find((i) => i.id === "pref-theme")?.label).toBe("Switch to light mode");
    allDefault.items.find((i) => i.id === "pref-theme")!.run();
    expect(allDefault.toggleTheme).toHaveBeenCalledOnce();

    allDefault.items.find((i) => i.id === "pref-shortcuts")!.run();
    expect(allDefault.openShortcuts).toHaveBeenCalledOnce();

    allDefault.items.find((i) => i.id === "activity-search")!.run();
    expect(allDefault.navigate).toHaveBeenCalledWith("/transactions", { focusSearch: true });

    allDefault.items.find((i) => i.id === "pref-report")!.run();
    expect(allDefault.navigate).toHaveBeenCalledWith("/settings#report");

    // Exercise remaining action, navigation, date-range, and category callbacks.
    allDefault.items.find((i) => i.id === "action-add-expense")!.run();
    allDefault.items.find((i) => i.id === "action-add-income")!.run();
    allDefault.items.find((i) => i.id === "action-add-transfer")!.run();
    expect(allDefault.openAdd).toHaveBeenCalledWith({ type: "expense" });
    expect(allDefault.openAdd).toHaveBeenCalledWith({ type: "income" });
    expect(allDefault.openAdd).toHaveBeenCalledWith({ type: "transfer" });

    for (const id of ["nav-home", "nav-budget", "nav-activity", "nav-accounts", "nav-settings"]) {
      allDefault.items.find((i) => i.id === id)!.run();
    }
    expect(allDefault.navigate).toHaveBeenCalledWith("/");
    expect(allDefault.navigate).toHaveBeenCalledWith("/budget");
    expect(allDefault.navigate).toHaveBeenCalledWith("/transactions");
    expect(allDefault.navigate).toHaveBeenCalledWith("/accounts");
    expect(allDefault.navigate).toHaveBeenCalledWith("/settings");

    allDefault.items.find((i) => i.id === "activity-today")!.run();
    allDefault.items.find((i) => i.id === "activity-yesterday")!.run();
    allDefault.items.find((i) => i.id === "activity-month")!.run();
    allDefault.items.find((i) => i.id === "category-filter-cat-food")!.run();
    expect(allDefault.navigate).toHaveBeenCalledWith("/transactions?categoryId=cat-food");
  });
});
