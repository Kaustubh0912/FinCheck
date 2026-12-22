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
vi.mock("../components/AccountSheet", () => ({ AccountSheet: () => null }));
vi.mock("../components/GoalActionSheet", () => ({ GoalActionSheet: () => null }));
vi.mock("../components/accounts/AccountRowCard", () => ({
  AccountRowCard: ({ account }: { account: Account }) => <div>{account.name}</div>,
}));
vi.mock("../components/accounts/GoalAccountCard", () => ({
  GoalAccountCard: ({ account }: { account: Account }) => <div>{account.name}</div>,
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

  it("keeps a non-goal savings account visible in Balances", () => {
    mockUseAccountReorder.mockReturnValue(accountHookState({ orderedAccounts: [makeAccount()] }));

    render(<MemoryRouter><Accounts /></MemoryRouter>);

    expect(screen.getByRole("button", { name: "Balances (1)" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Rainy day savings")).toBeInTheDocument();
  });

  it("shows the empty state only after a successful empty response", () => {
    mockUseAccountReorder.mockReturnValue(accountHookState({ orderedAccounts: [] }));

    render(<MemoryRouter><Accounts /></MemoryRouter>);

    expect(screen.getByText("No accounts yet")).toBeInTheDocument();
  });
});
