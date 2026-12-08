// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Account, Category } from "../../lib/types";
import { api } from "../client";
import { useAccounts, useDeleteAccount, useReorderAccounts, useSaveAccount } from "./accounts";
import { useCategories, useDeleteCategory, useSaveCategory } from "./categories";
import { useSplits, useCreateSplit, useRepaySplit } from "./splits";
import { useSummary } from "./summary";
import { useDeleteTransaction, useSaveTransaction, useTransactions } from "./transactions";

vi.mock("../client", () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

function setupHook<T>(callback: () => T) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 10_000 }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return { ...renderHook(callback, { wrapper: Wrapper }), queryClient };
}

const account: Account = {
  id: "account-1", name: "Wallet", type: "cash", openingBalance: 0, goalTarget: null,
  color: "green", icon: "wallet", archived: false, createdAt: "2026-01-01", balance: 0, order: 0,
};

const category: Category = { id: "category-1", name: "Food", kind: "expense", color: "green", icon: "food" };

afterEach(() => vi.clearAllMocks());

describe("account and category hooks", () => {
  it("loads accounts and categories from their domain endpoints", async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({ data: [account] } as never)
      .mockResolvedValueOnce({ data: [category] } as never);

    const accounts = setupHook(() => useAccounts());
    await waitFor(() => expect(accounts.result.current.data).toEqual([account]));
    expect(api.get).toHaveBeenNthCalledWith(1, "/accounts");

    const categories = setupHook(() => useCategories());
    await waitFor(() => expect(categories.result.current.data).toEqual([category]));
    expect(api.get).toHaveBeenNthCalledWith(2, "/categories");
  });

  it("creates and edits accounts, invalidating accounts and summary", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: account } as never);
    vi.mocked(api.patch).mockResolvedValueOnce({ data: account } as never);
    const { result, queryClient } = setupHook(() => useSaveAccount());
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await act(async () => { await result.current.mutateAsync({ name: "Wallet", type: "cash", openingBalance: 0, goalTarget: null, color: "green", icon: "wallet" }); });
    await act(async () => { await result.current.mutateAsync({ id: "account-1", name: "Updated" }); });

    expect(api.post).toHaveBeenCalledWith("/accounts", { name: "Wallet", type: "cash", openingBalance: 0, goalTarget: null, color: "green", icon: "wallet" });
    expect(api.patch).toHaveBeenCalledWith("/accounts/account-1", { name: "Updated" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["accounts"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["summary"] });
  });

  it("deletes accounts and categories with the appropriate invalidations", async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: {} } as never);
    const accountHook = setupHook(() => useDeleteAccount());
    const accountInvalidate = vi.spyOn(accountHook.queryClient, "invalidateQueries");
    await act(async () => { await accountHook.result.current.mutateAsync("account-1"); });
    expect(api.delete).toHaveBeenCalledWith("/accounts/account-1");
    expect(accountInvalidate).toHaveBeenCalledWith({ queryKey: ["accounts"] });
    expect(accountInvalidate).toHaveBeenCalledWith({ queryKey: ["summary"] });

    const categoryHook = setupHook(() => useDeleteCategory());
    const categoryInvalidate = vi.spyOn(categoryHook.queryClient, "invalidateQueries");
    await act(async () => { await categoryHook.result.current.mutateAsync("category-1"); });
    expect(api.delete).toHaveBeenCalledWith("/categories/category-1");
    expect(categoryInvalidate).toHaveBeenCalledWith({ queryKey: ["categories"] });
    expect(categoryInvalidate).toHaveBeenCalledWith({ queryKey: ["transactions"] });
  });

  it("creates and edits categories, invalidating the category list", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: category } as never);
    vi.mocked(api.patch).mockResolvedValueOnce({ data: category } as never);
    const { result, queryClient } = setupHook(() => useSaveCategory());
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await act(async () => { await result.current.mutateAsync({ name: "Food", kind: "expense", color: "green", icon: "food" }); });
    await act(async () => { await result.current.mutateAsync({ id: "category-1", name: "Meals" }); });

    expect(api.post).toHaveBeenCalledWith("/categories", { name: "Food", kind: "expense", color: "green", icon: "food" });
    expect(api.patch).toHaveBeenCalledWith("/categories/category-1", { name: "Meals" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["categories"] });
  });
});

describe("account reorder hook", () => {
  it("sends order updates, cancels in-flight reads, and invalidates after success", async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({ data: {} } as never);
    const { result, queryClient } = setupHook(() => useReorderAccounts());
    queryClient.setQueryData(["accounts"], [account]);
    const cancel = vi.spyOn(queryClient, "cancelQueries");
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await act(async () => { await result.current.mutateAsync([{ id: "account-1", order: 2 }]); });

    expect(api.patch).toHaveBeenCalledWith("/accounts/reorder", { updates: [{ id: "account-1", order: 2 }] });
    expect(cancel).toHaveBeenCalledWith({ queryKey: ["accounts"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["accounts"] });
  });

  it("restores cached accounts when the reorder request fails", async () => {
    vi.mocked(api.patch).mockRejectedValueOnce(new Error("save failed"));
    const { result, queryClient } = setupHook(() => useReorderAccounts());
    queryClient.setQueryData(["accounts"], [account]);

    await act(async () => {
      await expect(result.current.mutateAsync([{ id: "account-1", order: 3 }])).rejects.toThrow("save failed");
    });

    expect(queryClient.getQueryData(["accounts"])).toEqual([account]);
    expect(api.patch).toHaveBeenCalledWith("/accounts/reorder", { updates: [{ id: "account-1", order: 3 }] });
  });
});

describe("split hooks", () => {
  it("passes settled filters only when they are provided", async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({ data: [] } as never)
      .mockResolvedValueOnce({ data: [] } as never);
    const all = setupHook(() => useSplits());
    await waitFor(() => expect(all.result.current.data).toEqual([]));
    const settled = setupHook(() => useSplits(true));
    await waitFor(() => expect(settled.result.current.data).toEqual([]));

    expect(api.get).toHaveBeenNthCalledWith(1, "/splits", { params: undefined });
    expect(api.get).toHaveBeenNthCalledWith(2, "/splits", { params: { settled: true } });
  });

  it("creates a split and repays one while refreshing money and split data", async () => {
    vi.mocked(api.post)
      .mockResolvedValueOnce({ data: { id: "split-1" } } as never)
      .mockResolvedValueOnce({ data: { id: "split-1", settled: true } } as never);
    const create = setupHook(() => useCreateSplit());
    const createInvalidate = vi.spyOn(create.queryClient, "invalidateQueries");
    await act(async () => {
      await create.result.current.mutateAsync({ totalAmount: 1200, myShare: 600, fromAccountId: "account-1", note: "Lunch" });
    });
    expect(api.post).toHaveBeenNthCalledWith(1, "/splits", { totalAmount: 1200, myShare: 600, fromAccountId: "account-1", note: "Lunch" });
    expect(createInvalidate).toHaveBeenCalledWith({ queryKey: ["splits"] });
    expect(createInvalidate).toHaveBeenCalledWith({ queryKey: ["transactions"] });
    expect(createInvalidate).toHaveBeenCalledWith({ queryKey: ["accounts"] });
    expect(createInvalidate).toHaveBeenCalledWith({ queryKey: ["summary"] });

    const repay = setupHook(() => useRepaySplit());
    const repayInvalidate = vi.spyOn(repay.queryClient, "invalidateQueries");
    await act(async () => {
      await repay.result.current.mutateAsync({ id: "split-1", amount: 600, toAccountId: "account-2" });
    });
    expect(api.post).toHaveBeenNthCalledWith(2, "/splits/split-1/repay", { amount: 600, toAccountId: "account-2" });
    expect(repayInvalidate).toHaveBeenCalledWith({ queryKey: ["splits"] });
    expect(repayInvalidate).toHaveBeenCalledWith({ queryKey: ["transactions"] });
    expect(repayInvalidate).toHaveBeenCalledWith({ queryKey: ["accounts"] });
    expect(repayInvalidate).toHaveBeenCalledWith({ queryKey: ["summary"] });
  });
});

describe("summary and transaction hooks", () => {
  it("queries summaries with date range and local-midnight context", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { income: 100 } } as never);
    const range = { from: "2026-01-01", to: "2026-01-31" };
    const now = new Date();
    const expectedTodayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const { result } = setupHook(() => useSummary(range));
    await waitFor(() => expect(result.current.data).toEqual({ income: 100 }));

    const [, request] = vi.mocked(api.get).mock.calls[0];
    expect(request).toMatchObject({ params: { ...range } });
    expect(request?.params?.todayStart).toBe(expectedTodayStart);
  });

  it("removes empty transaction filters and honors disabled queries", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: [] } as never);
    const { result } = setupHook(() => useTransactions({ type: "expense", q: "", accountId: undefined }));
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(api.get).toHaveBeenCalledWith("/transactions", { params: { type: "expense" } });

    const disabled = setupHook(() => useTransactions({}, false));
    expect(disabled.result.current.fetchStatus).toBe("idle");
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it("creates, edits, and deletes transactions while invalidating money queries", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: { id: "txn-new" } } as never);
    vi.mocked(api.patch).mockResolvedValueOnce({ data: { id: "txn-1" } } as never);
    vi.mocked(api.delete).mockResolvedValueOnce({ data: {} } as never);

    const save = setupHook(() => useSaveTransaction());
    const saveInvalidate = vi.spyOn(save.queryClient, "invalidateQueries");
    const input = { type: "expense" as const, amount: 12, note: "Coffee" };
    await act(async () => { await save.result.current.mutateAsync(input); });
    await act(async () => { await save.result.current.mutateAsync({ ...input, id: "txn-1" }); });
    expect(api.post).toHaveBeenCalledWith("/transactions", input);
    expect(api.patch).toHaveBeenCalledWith("/transactions/txn-1", { type: "expense", amount: 12, note: "Coffee" });
    expect(saveInvalidate).toHaveBeenCalledWith({ queryKey: ["transactions"] });
    expect(saveInvalidate).toHaveBeenCalledWith({ queryKey: ["accounts"] });
    expect(saveInvalidate).toHaveBeenCalledWith({ queryKey: ["summary"] });

    const remove = setupHook(() => useDeleteTransaction());
    await act(async () => { await remove.result.current.mutateAsync("txn-1"); });
    expect(api.delete).toHaveBeenCalledWith("/transactions/txn-1");
    expect(vi.mocked(api.delete)).toHaveBeenCalledTimes(1);
  });
});
