// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import { BudgetWidget } from "./BudgetWidget";

describe("BudgetWidget", () => {
  it("renders the daily spending allowance as a native meter for the current month", () => {
    render(<BudgetWidget expense={20_000} todayExpense={1_000} monthlyBudget={100_000} />);

    const meter = screen.getByRole("meter", { name: "Daily spending allowance" });
    expect(meter).toHaveAttribute("min", "0");
    expect(meter).toHaveAttribute("aria-valuetext", expect.stringContaining("spent of"));
    expect(screen.getByText(/spent today/i)).toBeInTheDocument();
  });

  it("marks overspending with a danger state", () => {
    const { container } = render(
      <BudgetWidget expense={95_000} todayExpense={90_000} monthlyBudget={100_000} />
    );

    expect(container.querySelector(".budget-widget")).toHaveAttribute("data-status", "danger");
    expect(screen.getByText(/over budget/i)).toBeInTheDocument();
  });

  it("shows a historical month summary without daily allowance when viewing a past month", () => {
    const pastMonth = new Date(2024, 0, 15);
    render(
      <BudgetWidget
        expense={120_000}
        todayExpense={0}
        monthlyBudget={100_000}
        selectedMonth={pastMonth}
      />
    );

    expect(screen.getByText("Month summary")).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Monthly spending against budget" })).toBeInTheDocument();
    expect(screen.getByText(/over budget/i)).toBeInTheDocument();
    expect(screen.queryByText(/spent today/i)).not.toBeInTheDocument();
  });

  it("shows planned month messaging without daily projection for a future month", () => {
    const futureMonth = new Date(2099, 5, 1);
    render(
      <BudgetWidget
        expense={0}
        todayExpense={0}
        monthlyBudget={100_000}
        selectedMonth={futureMonth}
      />
    );

    expect(screen.getByText("Planned month")).toBeInTheDocument();
    expect(screen.getByText(/activates once this month begins/i)).toBeInTheDocument();
    expect(screen.queryByText(/spent today/i)).not.toBeInTheDocument();
  });

  it("renders nothing when no monthly budget is configured", () => {
    const { container } = render(<BudgetWidget expense={0} todayExpense={0} monthlyBudget={null} />);

    expect(container).toBeEmptyDOMElement();
  });
});
