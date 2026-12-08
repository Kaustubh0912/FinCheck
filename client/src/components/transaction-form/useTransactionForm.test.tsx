// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FormEvent } from "react";
import type { Transaction } from "../../lib/types";
import { useTransactionForm } from "./useTransactionForm";

const mocks = vi.hoisted(() => ({
  accounts: [
    { id: "checking", type: "bank", archived: false },
    { id: "cash", type: "cash", archived: false },
    { id: "savings", type: "savings", archived: false },
    { id: "archived", type: "bank", archived: true },
  ],
  categories: [
    { id: "food", kind: "expense" },
    { id: "salary", kind: "income" },
  ],
  save: vi.fn(),
  remove: vi.fn(),
  split: vi.fn(),
}));

vi.mock("../../api/hooks", () => ({
  useAccounts: () => ({ data: mocks.accounts }),
  useCategories: () => ({ data: mocks.categories }),
  useSaveTransaction: () => ({ isPending: false, mutate: mocks.save }),
  useDeleteTransaction: () => ({ isPending: false, mutate: mocks.remove }),
  useCreateSplit: () => ({ isPending: false, mutate: mocks.split }),
}));

type MutationCallbacks = { onSuccess?: () => void; onError?: (error: unknown) => void };
const submitEvent = () => ({ preventDefault: vi.fn() }) as unknown as FormEvent<HTMLFormElement>;

afterEach(() => {
  vi.clearAllMocks();
  mocks.save.mockReset();
  mocks.remove.mockReset();
  mocks.split.mockReset();
});

describe("useTransactionForm", () => {
  it("initializes a new expense from live accounts and filters categories by type", () => {
    const onClose = vi.fn();
    const { result } = renderHook(() => useTransactionForm({ open: true, onClose }));

    expect(result.current.type).toBe("expense");
    expect(result.current.liveAccounts.map(({ id }) => id)).toEqual(["checking", "cash"]);
    expect(result.current.fromAccountId).toBe("checking");
    expect(result.current.toAccountId).toBe("cash");
    expect(result.current.catsForType.map(({ id }) => id)).toEqual(["food"]);
    expect(result.current.canSubmit).toBe(false);
  });

  it("sanitizes decimal fields and clears the category when the transaction type changes", () => {
    const { result } = renderHook(() => useTransactionForm({ open: true, onClose: vi.fn() }));
    act(() => {
      result.current.changeAmount("$12.3.4");
      result.current.changeMyShare("6a.5.0");
      result.current.setCategoryId("food");
    });
    expect(result.current.amount).toBe("12.34");
    expect(result.current.myShare).toBe("6.50");

    act(() => result.current.changeType("income"));
    expect(result.current.type).toBe("income");
    expect(result.current.categoryId).toBe("");
    expect(result.current.catsForType.map(({ id }) => id)).toEqual(["salary"]);
  });

  it("validates amount, account selection, and distinct transfer accounts", () => {
    const { result } = renderHook(() => useTransactionForm({ open: true, onClose: vi.fn() }));
    act(() => result.current.submit(submitEvent()));
    expect(result.current.error).toBe("Enter an amount greater than zero.");

    act(() => {
      result.current.changeAmount("10");
      result.current.changeType("transfer");
      result.current.setFromAccountId("checking");
      result.current.setToAccountId("checking");
    });
    expect(result.current.canSubmit).toBe(false);
    act(() => result.current.submit(submitEvent()));
    expect(result.current.error).toBe("Pick two different accounts.");

    act(() => result.current.setToAccountId("cash"));
    expect(result.current.canSubmit).toBe(true);
  });

  it("submits a transfer with normalized payload and closes on success", () => {
    const onClose = vi.fn();
    const { result } = renderHook(() => useTransactionForm({ open: true, onClose }));
    act(() => {
      result.current.changeType("transfer");
      result.current.changeAmount("25.50");
      result.current.setCategoryId("food");
      result.current.setNote("  move money  ");
    });

    act(() => result.current.submit(submitEvent()));
    expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({
      type: "transfer", amount: 25.5, note: "move money", categoryId: null,
      fromAccountId: "checking", toAccountId: "cash",
    }), expect.any(Object));
    const callbacks = mocks.save.mock.calls[0]?.[1] as MutationCallbacks;
    act(() => callbacks.onSuccess?.());
    expect(onClose).toHaveBeenCalledOnce();
    expect(result.current.savedMessage).toBe("Transaction added");
  });

  it("requires the recipient for income and reports request errors", () => {
    const { result } = renderHook(() => useTransactionForm({ open: true, onClose: vi.fn() }));
    act(() => {
      result.current.changeType("income");
      result.current.changeAmount("100");
      result.current.setToAccountId("");
    });
    expect(result.current.canSubmit).toBe(false);
    act(() => result.current.submit(submitEvent()));
    expect(result.current.error).toBe("Choose the account to add money to.");

    act(() => result.current.setToAccountId("checking"));
    act(() => result.current.submit(submitEvent()));
    const callbacks = mocks.save.mock.calls.at(-1)?.[1] as MutationCallbacks;
    act(() => callbacks.onError?.(new Error("offline")));
    expect(result.current.error).toBe("offline");
  });

  it("validates split shares and creates a split with an equal-share calculation", () => {
    const onClose = vi.fn();
    const { result } = renderHook(() => useTransactionForm({ open: true, onClose }));
    act(() => {
      result.current.changeType("split");
      result.current.changeAmount("20");
    });
    act(() => result.current.submit(submitEvent()));
    expect(result.current.error).toBe("Enter your share.");

    act(() => {
      result.current.setSplitMode("equal");
      result.current.setNumPeople(3);
      result.current.setCategoryId("food");
      result.current.setNote("  dinner  ");
      result.current.setExcludeFromBudget(true);
    });
    act(() => result.current.submit(submitEvent()));
    expect(mocks.split).toHaveBeenCalledWith(expect.objectContaining({
      totalAmount: 20, myShare: 6.67, fromAccountId: "checking", categoryId: "food",
      note: "dinner", excludeFromBudget: true,
    }), expect.any(Object));
    const callbacks = mocks.split.mock.calls[0]?.[1] as MutationCallbacks;
    act(() => callbacks.onSuccess?.());
    expect(onClose).toHaveBeenCalledOnce();
    expect(result.current.savedMessage).toBe("Split added");
  });

  it("rejects excessive split shares and removes the currently edited transaction", () => {
    const onClose = vi.fn();
    const editing = {
      id: "txn-1", type: "expense", amount: 1000, date: "2026-01-02T00:00:00.000Z", note: "Old note",
      fromAccountId: "checking", toAccountId: null, categoryId: null, excludeFromBudget: false,
      createdAt: "2026-01-01T00:00:00.000Z", fromAccount: null, toAccount: null, category: null,
    } satisfies Transaction;
    const { result } = renderHook(() => useTransactionForm({ open: true, onClose, editing }));

    expect(result.current.amount).toBe("10");
    expect(result.current.note).toBe("Old note");
    act(() => {
      result.current.changeType("split");
      result.current.changeAmount("10");
    });
    act(() => result.current.changeMyShare("11"));
    act(() => result.current.submit(submitEvent()));
    expect(result.current.error).toBe("Your share cannot be greater than the total amount.");

    act(() => result.current.remove());
    expect(mocks.remove).toHaveBeenCalledWith("txn-1", expect.any(Object));
    const callbacks = mocks.remove.mock.calls[0]?.[1] as MutationCallbacks;
    act(() => callbacks.onSuccess?.());
    expect(onClose).toHaveBeenCalledOnce();
  });
});
