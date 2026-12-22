// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Account } from "../lib/types";
import { Accounts } from "./Accounts";

const mockUseAccountReorder = vi.fn();

vi.mock("../components/accounts/useAccountReorder", () => ({
  useAccountReorder: () => mockUseAccountReorder(),
}));
vi.mock("../components/AccountSheet", () => ({
  AccountSheet: ({ open, editing, onClose }: { open: boolean; editing?: Account; onClose: () => void }) =>
    open ? (
      <div data-testid="account-sheet">
        {editing ? `edit:${editing.name}` : "new"}
        <button type="button" onClick={onClose}>Close account</button>
      </div>
    ) : null,
}));
vi.mock("../components/GoalActionSheet", () => ({
  GoalActionSheet: ({ open, goal, mode, onClose }: { open: boolean; goal: Account; mode: string; onClose: () => void }) =>
    open ? (
      <div data-testid="goal-sheet">
        {mode}:{goal.name}
        <button type="button" onClick={onClose}>Close goal</button>
      </div>
    ) : null,
}));
vi.mock("../components/accounts/AccountRowCard", () => ({
  AccountRowCard: ({ account, onEdit }: { account: Account; onEdit: (a: Account) => void }) => (
    <button type="button" onClick={() => onEdit(account)}>{account.name}</button>
  ),
}));
vi.mock("../components/accounts/GoalAccountCard", () => ({
  GoalAccountCard: ({
    account,
    onEdit,
    onGoalAction,
  }: {
    account: Account;
    onEdit: (a: Account) => void;
    onGoalAction: (a: Account, mode: "add" | "withdraw") => void;
  }) => (
    <div>
      <button type="button" onClick={() => onEdit(account)}>{account.name}</button>
      <button type="button" onClick={() => onGoalAction(account, "add")}>Contribute {account.name}</button>
    </div>
  ),
}));

function makeAccount(overrides: Partial<Account> = {}): Account {
  return {
    id: "savings-1",
    name: "Rainy day savings",
    type: "savings",
    icon: "piggy",
    color: "green",
    balance: 50_000,
    openingBalance: 50_000,
    archived: false,
    goalTarget: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    order: 0,
    ...overrides,
  };
}

function accountHookState(overrides: Record<string, unknown> = {}) {
  return {
    orderedAccounts: [],
    hasData: true,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    handleDragStart: vi.fn(),
    handleDragOver: vi.fn(),
    handleDragEnd: vi.fn(),
    getDragState: () => ({ isDragged: false, dropEdge: "none" as const }),
    ...overrides,
  };
}

describe("Accounts page query states", () => {
  beforeEach(() => mockUseAccountReorder.mockReset());

  it("shows a loading state instead of an empty account message", () => {
    mockUseAccountReorder.mockReturnValue(accountHookState({ hasData: false, isLoading: true }));

    render(<MemoryRouter><Accounts /></MemoryRouter>);

    expect(screen.getByLabelText("Loading accounts")).toBeInTheDocument();
    expect(screen.queryByText("No accounts yet")).not.toBeInTheDocument();
  });

  it("shows a retry state when accounts fail to load", async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    mockUseAccountReorder.mockReturnValue(
      accountHookState({ hasData: false, isLoading: false, isError: true, refetch })
    );

    render(<MemoryRouter><Accounts /></MemoryRouter>);

    expect(screen.getByRole("alert")).toHaveTextContent("Accounts could not be loaded.");
    expect(screen.queryByText("No accounts yet")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("keeps a non-goal savings account visible in Balances and shows archived accounts", async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    const goal = makeAccount({ id: "goal-1", name: "Laptop fund", goalTarget: 100_000 });
    const archived = makeAccount({ id: "arch-1", name: "Old bank", type: "bank", archived: true });
    mockUseAccountReorder.mockReturnValue(
      accountHookState({
        orderedAccounts: [makeAccount(), goal, archived],
        isError: true,
        refetch,
      })
    );

    render(<MemoryRouter><Accounts /></MemoryRouter>);

    expect(screen.getByRole("alert")).toHaveTextContent(/showing saved account data/i);
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);

    expect(screen.getByRole("button", { name: "Balances (1)" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Rainy day savings")).toBeInTheDocument();
    expect(screen.getByText("Old bank")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Old bank" }));
    expect(screen.getByTestId("account-sheet")).toHaveTextContent("edit:Old bank");
    await user.click(screen.getByRole("button", { name: "Close account" }));

    await user.click(screen.getByRole("button", { name: "Add account" }));
    expect(screen.getByTestId("account-sheet")).toHaveTextContent("new");
    await user.click(screen.getByRole("button", { name: "Close account" }));

    await user.click(screen.getByRole("button", { name: "Savings Goals (1)" }));
    expect(screen.getByText("Laptop fund")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Contribute Laptop fund" }));
    expect(screen.getByTestId("goal-sheet")).toHaveTextContent("add:Laptop fund");
    await user.click(screen.getByRole("button", { name: "Close goal" }));

    await user.click(screen.getByRole("button", { name: "Balances (1)" }));
    expect(screen.getByText("Rainy day savings")).toBeInTheDocument();
  });

  it("shows empty states for both Balances and Savings Goals after a successful empty response", async () => {
    const user = userEvent.setup();
    mockUseAccountReorder.mockReturnValue(accountHookState({ orderedAccounts: [] }));

    render(<MemoryRouter><Accounts /></MemoryRouter>);

    expect(screen.getByText("No accounts yet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Savings Goals (0)" }));
    expect(screen.getByText("No savings goals yet")).toBeInTheDocument();
  });
});
