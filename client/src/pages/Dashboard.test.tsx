// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "./Dashboard";

const mockUseSummary = vi.fn();
const mockUseTransactions = vi.fn();
const mockUseAuth = vi.fn();
const mockSheetState = vi.fn();

vi.mock("../auth/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("../api/hooks", () => ({
  useSummary: (...args: unknown[]) => mockUseSummary(...args),
  useTransactions: (...args: unknown[]) => mockUseTransactions(...args),
}));

vi.mock("../components/Sheet", () => ({
  Sheet: ({ open, title, children, onClose }: {
    open: boolean;
    title?: React.ReactNode;
    children: React.ReactNode;
    onClose: () => void;
  }) =>
    open ? (
      <section role="dialog" aria-label={typeof title === "string" ? title : "Category details"}>
        {title}
        <button type="button" onClick={onClose}>Close sheet</button>
        {children}
      </section>
    ) : null,
}));

vi.mock("../components/AddTransactionSheet", () => ({
  AddTransactionSheet: ({ open, editing, onClose }: { open: boolean; editing?: { id: string }; onClose: () => void }) => {
    mockSheetState({ open, editingId: editing?.id });
    return open ? (
      <div data-testid="add-sheet">
        {editing ? `edit:${editing.id}` : "new"}
        <button type="button" onClick={onClose}>Close add sheet</button>
      </div>
    ) : null;
  },
}));

const sampleTxns = [
  {
    id: "t1",
    type: "expense" as const,
    amount: 45000,
    date: "2026-12-20T10:00:00Z",
    note: "Lunch",
    fromAccountId: "a1",
    toAccountId: null,
    categoryId: "c1",
    fromAccount: { id: "a1", name: "HDFC Savings", icon: "bank", color: "teal" },
    toAccount: null,
    category: { id: "c1", name: "Food", icon: "utensils", color: "orange", kind: "expense" as const },
    createdAt: "",
    excludeFromBudget: true,
  },
  {
    id: "t2",
    type: "income" as const,
    amount: 500000,
    date: "2026-12-19T10:00:00Z",
    note: "",
    fromAccountId: null,
    toAccountId: "a1",
    categoryId: null,
    fromAccount: null,
    toAccount: { id: "a1", name: "HDFC Savings", icon: "bank", color: "teal" },
    category: null,
    createdAt: "",
  },
  {
    id: "t3",
    type: "transfer" as const,
    amount: 100000,
    date: "2026-12-18T10:00:00Z",
    note: "",
    fromAccountId: "a1",
    toAccountId: "a2",
    categoryId: null,
    fromAccount: { id: "a1", name: "HDFC Savings", icon: "bank", color: "teal" },
    toAccount: { id: "a2", name: "Wallet Cash", icon: "cash", color: "green" },
    category: null,
    createdAt: "",
  },
  {
    id: "t4",
    type: "saving" as const,
    amount: 200000,
    date: "2026-12-17T10:00:00Z",
    note: "",
    fromAccountId: "a1",
    toAccountId: "a3",
    categoryId: null,
    fromAccount: { id: "a1", name: "HDFC Savings", icon: "bank", color: "teal" },
    toAccount: { id: "a3", name: "Emergency Fund", icon: "piggy", color: "green" },
    category: null,
    createdAt: "",
  },
  {
    id: "t5",
    type: "reimbursement" as const,
    amount: 25000,
    date: "2026-12-16T10:00:00Z",
    note: "",
    fromAccountId: null,
    toAccountId: "a1",
    categoryId: null,
    fromAccount: null,
    toAccount: { id: "a1", name: "HDFC Savings", icon: "bank", color: "teal" },
    category: null,
    createdAt: "",
  },
];

const sampleSummary = {
  netWorth: 1250000,
  income: 400000,
  expense: 200000,
  todayExpense: 10000,
  investment: 0,
  openingBalance: 0,
  closingBalance: 0,
  range: { from: "", to: "" },
  accounts: [
    { id: "a1", name: "HDFC Savings", type: "bank", balance: 1000000, archived: false, icon: "bank", color: "teal", openingBalance: 0, goalTarget: null, createdAt: "", order: 0 },
    { id: "a2", name: "Wallet Cash", type: "cash", balance: 250000, archived: false, icon: "cash", color: "green", openingBalance: 0, goalTarget: null, createdAt: "", order: 1 },
  ],
  byCategory: [
    { categoryId: "c1", name: "Food", icon: "utensils", color: "orange", amount: 150000 },
    { categoryId: "c2", name: "Travel", icon: "car", color: "sky", amount: 50000 },
    { categoryId: "c3", name: "Bills", icon: "bills", color: "indigo", amount: 10000 },
    { categoryId: "c4", name: "Health", icon: "health", color: "red", amount: 10000 },
    { categoryId: "c5", name: "Coffee", icon: "coffee", color: "yellow", amount: 10000 },
    { categoryId: "c6", name: "Film", icon: "film", color: "pink", amount: 10000 },
    { categoryId: "c7", name: "Books", icon: "education", color: "violet", amount: 5000 },
  ],
};

describe("Dashboard", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({ user: { name: "Kaustubh", monthlyBudget: 500000 } });
    mockUseSummary.mockReset();
    mockUseTransactions.mockReset();
    mockSheetState.mockReset();
  });

  it("renders named account chips, budget pace summary, category shares, and recent transactions", async () => {
    const user = userEvent.setup();
    mockUseSummary.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: sampleSummary,
    });
    mockUseTransactions.mockImplementation((params: { categoryId?: string }) => ({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: params.categoryId ? [sampleTxns[0]] : sampleTxns,
    }));

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByText("HDFC Savings")).toBeInTheDocument();
    expect(screen.getByText("Wallet Cash")).toBeInTheDocument();
    expect(screen.getByText(/40% of/i)).toBeInTheDocument();
    expect(screen.getByText("61%")).toBeInTheDocument();
    expect(screen.getByText("Showing top 6 of 7 categories", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Lunch")).toBeInTheDocument();
    expect(screen.getByText("Off-budget")).toBeInTheDocument();
    expect(screen.getByText("Transfer")).toBeInTheDocument();
    expect(screen.getByText("Saving")).toBeInTheDocument();
    expect(screen.getByText("Reimbursement")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Food/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close sheet" }));

    await user.click(screen.getByRole("button", { name: /Lunch/i }));
    expect(screen.getByTestId("add-sheet")).toHaveTextContent("edit:t1");
    await user.click(screen.getByRole("button", { name: "Close add sheet" }));

    await user.click(screen.getByRole("button", { name: "Previous month" }));
    await user.click(screen.getByRole("button", { name: "Next month" }));
  });

  it("shows empty, setup, and loading states cleanly", async () => {
    const user = userEvent.setup();
    mockUseAuth.mockReturnValue({ user: { name: "Kaustubh", monthlyBudget: 0 } });
    mockUseSummary.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: { ...sampleSummary, accounts: [], byCategory: [] },
    });
    mockUseTransactions.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: [],
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Set monthly budget" })).toHaveAttribute("href", "/settings");
    expect(screen.getByRole("link", { name: "Add an account" })).toHaveAttribute("href", "/accounts");
    await user.click(screen.getAllByRole("button", { name: "Add transaction" })[0]);
    expect(screen.getByTestId("add-sheet")).toHaveTextContent("new");
    await user.click(screen.getByRole("button", { name: "Close add sheet" }));
  });

  it("shows skeletons while initial data is loading", () => {
    mockUseSummary.mockReturnValue({ isLoading: true, isError: false, refetch: vi.fn(), data: undefined });
    mockUseTransactions.mockReturnValue({ isLoading: true, isError: false, refetch: vi.fn(), data: [] });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByLabelText("Loading balance")).toBeInTheDocument();
    expect(screen.getByLabelText("Loading spending breakdown")).toBeInTheDocument();
    expect(screen.getByLabelText("Loading recent transactions")).toBeInTheDocument();
  });

  it("does not present failed summary or recent queries as zero or empty data", async () => {
    const user = userEvent.setup();
    const refetchSummary = vi.fn();
    const refetchRecent = vi.fn();
    mockUseSummary.mockReturnValue({ isLoading: false, isError: true, refetch: refetchSummary, data: undefined });
    mockUseTransactions.mockImplementation((params: { categoryId?: string; limit?: number }) => {
      if (params.categoryId) return { isLoading: false, isError: false, refetch: vi.fn(), data: [] };
      if (params.limit) return { isLoading: false, isError: true, refetch: refetchRecent, data: [] };
      return { isLoading: false, isError: false, refetch: vi.fn(), data: [] };
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByText("Balance data is unavailable.")).toBeInTheDocument();
    expect(screen.getByText("Spending categories are unavailable.")).toBeInTheDocument();
    expect(screen.getByText("Recent activity is unavailable.")).toBeInTheDocument();
    expect(screen.queryByText("No transactions yet")).not.toBeInTheDocument();
    expect(screen.queryByText("₹0")).not.toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Retry" })[0]);
    expect(refetchSummary).toHaveBeenCalledTimes(1);
    const retryButtons = screen.getAllByRole("button", { name: "Retry" });
    await user.click(retryButtons[retryButtons.length - 1]);
    expect(refetchRecent).toHaveBeenCalledTimes(1);
  });

  it("shows a retry state when category transactions fail", async () => {
    const user = userEvent.setup();
    const refetchCategory = vi.fn();
    mockUseSummary.mockReturnValue({ isLoading: false, isError: false, refetch: vi.fn(), data: sampleSummary });
    mockUseTransactions.mockImplementation((params: { categoryId?: string; limit?: number }) => {
      if (params.categoryId) return { isLoading: false, isError: true, refetch: refetchCategory, data: [] };
      return { isLoading: false, isError: false, refetch: vi.fn(), data: sampleTxns };
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: /Food/i }));
    expect(screen.getByText("Category transactions are unavailable.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetchCategory).toHaveBeenCalledTimes(1);
  });

  it("shows stale-data banner retry and category empty/loading states", async () => {
    const user = userEvent.setup();
    const refetchSummary = vi.fn();
    const refetchRecent = vi.fn();
    mockUseSummary.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: refetchSummary,
      data: { ...sampleSummary, expense: 600000 },
    });
    mockUseTransactions.mockImplementation((params: { categoryId?: string }) => {
      if (params.categoryId) return { isLoading: false, isError: false, refetch: vi.fn(), data: [] };
      return { isLoading: false, isError: true, refetch: refetchRecent, data: sampleTxns };
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByText(/over budget/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetchSummary).toHaveBeenCalledTimes(1);
    expect(refetchRecent).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /Food/i }));
    expect(screen.getByText("No matching entries")).toBeInTheDocument();
  });
});
