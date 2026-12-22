// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Budget } from "./Budget";

const mockUseAuth = vi.fn();
const mockUseSummary = vi.fn();

vi.mock("../auth/AuthContext", () => ({ useAuth: () => mockUseAuth() }));
vi.mock("../api/hooks", () => ({ useSummary: (...args: unknown[]) => mockUseSummary(...args) }));

describe("Budget page query states and affordability", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({ user: { monthlyBudget: 300_000 } });
    mockUseSummary.mockReset();
  });

  it("shows recovery instead of a zero-spend budget when the summary fails", async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    mockUseSummary.mockReturnValue({ isLoading: false, isError: true, refetch, data: undefined });

    render(
      <MemoryRouter>
        <Budget />
      </MemoryRouter>
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/budget data could not be loaded/i);
    expect(screen.queryByText("₹0")).not.toBeInTheDocument();
    expect(screen.queryByText("Daily spending allowance")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("shows loading skeleton and unset-budget setup state cleanly", () => {
    mockUseSummary.mockReturnValue({ isLoading: true, isError: false, refetch: vi.fn(), data: undefined });
    const { rerender } = render(
      <MemoryRouter>
        <Budget />
      </MemoryRouter>
    );
    expect(screen.getByLabelText("Loading budget")).toBeInTheDocument();

    mockUseAuth.mockReturnValue({ user: { monthlyBudget: 0 } });
    mockUseSummary.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: { expense: 0, todayExpense: 0, netWorth: 0 },
    });
    rerender(
      <MemoryRouter>
        <Budget />
      </MemoryRouter>
    );
    expect(screen.getByText("No monthly budget set")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Set budget in Settings" })).toHaveAttribute("href", "/settings");
  });

  it("evaluates affordability across verdicts and guards non-current months", async () => {
    const user = userEvent.setup();
    mockUseSummary.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: { expense: 50_000, todayExpense: 0, netWorth: 1_000_000 },
    });

    render(
      <MemoryRouter>
        <Budget />
      </MemoryRouter>
    );

    const input = screen.getByLabelText("Purchase amount");

    // Empty / invalid input clears consequence
    await user.type(input, "0");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.queryByText("Today's headroom")).not.toBeInTheDocument();

    // Small purchase -> green verdict
    await user.clear(input);
    await user.type(input, "50");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByText("Yes, you can afford this")).toBeInTheDocument();
    expect(screen.getByText("Today's headroom")).toBeInTheDocument();

    // Large within-budget purchase via Enter -> amber verdict
    await user.clear(input);
    await user.type(input, "1000{Enter}");
    expect(screen.getByText("Afford it, but it'll cost you")).toBeInTheDocument();

    // Over-budget purchase -> red verdict
    await user.clear(input);
    await user.type(input, "5000");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByText("This would put you over budget")).toBeInTheDocument();

    // Switching to past month disables affordability check and shows Month summary
    await user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByText(/switch back from/i)).toBeInTheDocument();
    expect(screen.getByText("Month summary")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("Allowance")).toBeInTheDocument();
  });

  it("shows stale-data retry banner when refresh fails with cached summary", async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    mockUseSummary.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch,
      data: { expense: 20_000, todayExpense: 1_000, netWorth: 500_000 },
    });

    render(
      <MemoryRouter>
        <Budget />
      </MemoryRouter>
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/could not load spending data/i);
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Allowance")).toBeInTheDocument();
  });
});
