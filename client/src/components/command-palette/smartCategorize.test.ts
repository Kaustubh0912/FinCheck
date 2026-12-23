import { describe, expect, it } from "vitest";
import type { Category, Transaction } from "../../lib/types";
import { buildCategoryHistory, suggestCategory } from "./smartCategorize";

const categories: Category[] = [
  { id: "c-food", name: "Food & Dining", kind: "expense", color: "orange", icon: "utensils" },
  { id: "c-coffee", name: "Coffee", kind: "expense", color: "yellow", icon: "coffee" },
  { id: "c-groceries", name: "Groceries", kind: "expense", color: "green", icon: "cart" },
  { id: "c-transport", name: "Transport", kind: "expense", color: "sky", icon: "car" },
  { id: "c-fuel", name: "Fuel", kind: "expense", color: "orange", icon: "fuel" },
  { id: "c-bills", name: "Bills & Utilities", kind: "expense", color: "indigo", icon: "bills" },
  { id: "c-subs", name: "Subscriptions", kind: "expense", color: "violet", icon: "film" },
  { id: "c-ent", name: "Entertainment", kind: "expense", color: "pink", icon: "film" },
  { id: "c-health", name: "Health", kind: "expense", color: "red", icon: "health" },
  { id: "c-salary", name: "Salary", kind: "income", color: "green", icon: "briefcase" },
  { id: "c-freelance", name: "Freelance", kind: "income", color: "teal", icon: "briefcase" },
  { id: "c-refund", name: "Refunds", kind: "income", color: "sky", icon: "rotate" },
];

function makeTxn(
  id: string,
  type: "expense" | "income",
  note: string,
  categoryId: string | null
): Transaction {
  return {
    id,
    type,
    amount: 20_000,
    date: "2026-12-20T10:00:00Z",
    note,
    fromAccountId: type === "expense" ? "a1" : null,
    toAccountId: type === "income" ? "a1" : null,
    categoryId,
    fromAccount: null,
    toAccount: null,
    category: null,
    createdAt: "",
  };
}

describe("suggestCategory", () => {
  it("prioritizes exact category name mentions over history and keywords", () => {
    const history = buildCategoryHistory([
      makeTxn("t1", "expense", "food order", "c-groceries"),
    ]);
    expect(suggestCategory("food & dining", "expense", categories, history)).toEqual({
      category: categories[0],
      reason: "exact",
    });
    expect(suggestCategory("coffee", "expense", categories, history)).toEqual({
      category: categories[1],
      reason: "exact",
    });
  });

  it("learns from exact past notes and weighted tokens, breaking ties by recency", () => {
    const history = buildCategoryHistory([
      // Newest first (matches API sort order).
      makeTxn("t1", "expense", "A2B meal", "c-food"),
      makeTxn("t2", "expense", "A2B meal", "c-groceries"),
      makeTxn("t3", "expense", "Sagar Ratna dosa", "c-food"),
      makeTxn("t4", "expense", "Deleted cat note", "deleted-id"),
      makeTxn("t5", "expense", "Morning brew", "c-coffee"),
      makeTxn("t6", "income", "Acme retainer", "c-freelance"),
    ]);

    expect(suggestCategory("a2b meal", "expense", categories, history)).toEqual({
      category: categories[0],
      reason: "history",
    });
    expect(suggestCategory("sagar ratna", "expense", categories, history)).toEqual({
      category: categories[0],
      reason: "history",
    });
    expect(suggestCategory("acme retainer", "income", categories, history)).toEqual({
      category: categories[10],
      reason: "history",
    });
    expect(suggestCategory("deleted cat note", "expense", categories, history)).toBeUndefined();
  });

  it("maps India-friendly merchants to the most specific matching user category", () => {
    expect(suggestCategory("swiggy biryani", "expense", categories)).toEqual({
      category: categories[0],
      reason: "keyword",
    });
    expect(suggestCategory("starbucks", "expense", categories)).toEqual({
      category: categories[1],
      reason: "keyword",
    });
    expect(suggestCategory("blinkit milk", "expense", categories)).toEqual({
      category: categories[2],
      reason: "keyword",
    });
    expect(suggestCategory("uber auto", "expense", categories)).toEqual({
      category: categories[3],
      reason: "keyword",
    });
    expect(suggestCategory("hpcl petrol", "expense", categories)).toEqual({
      category: categories[4],
      reason: "keyword",
    });
    expect(suggestCategory("jiofiber recharge", "expense", categories)).toEqual({
      category: categories[5],
      reason: "keyword",
    });
    expect(suggestCategory("netflix", "expense", categories)).toEqual({
      category: categories[6],
      reason: "keyword",
    });
    expect(suggestCategory("bookmyshow pvr", "expense", categories)).toEqual({
      category: categories[7],
      reason: "keyword",
    });
    expect(suggestCategory("apollo medicine", "expense", categories)).toEqual({
      category: categories[8],
      reason: "keyword",
    });
    expect(suggestCategory("amazon refund", "income", categories)).toEqual({
      category: categories[11],
      reason: "keyword",
    });
    expect(suggestCategory("client invoice", "income", categories)).toEqual({
      category: categories[10],
      reason: "keyword",
    });
  });

  it("falls back to broader categories when specific ones do not exist", () => {
    const basic: Category[] = [
      { id: "b-food", name: "Food", kind: "expense", color: "orange", icon: "utensils" },
      { id: "b-travel", name: "Travel", kind: "expense", color: "sky", icon: "car" },
      { id: "b-fun", name: "Entertainment", kind: "expense", color: "pink", icon: "film" },
    ];
    expect(suggestCategory("starbucks", "expense", basic)?.category.id).toBe("b-food");
    expect(suggestCategory("petrol", "expense", basic)?.category.id).toBe("b-travel");
    expect(suggestCategory("netflix", "expense", basic)?.category.id).toBe("b-fun");
  });

  it("avoids short-substring false positives and supports prefixes on category names", () => {
    expect(suggestCategory("practice session", "expense", categories)).toBeUndefined();
    expect(suggestCategory("upgrade plan", "expense", [{ id: "h", name: "Rent", kind: "expense", color: "slate", icon: "house" }])).toBeUndefined();
    expect(suggestCategory("groc", "expense", categories)).toEqual({
      category: categories[2],
      reason: "keyword",
    });
    expect(suggestCategory("transp", "expense", categories)).toEqual({
      category: categories[3],
      reason: "keyword",
    });
    expect(suggestCategory("", "expense", categories)).toBeUndefined();
  });
});
