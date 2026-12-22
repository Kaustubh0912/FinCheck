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

describe("Budget page query states", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({ user: { monthlyBudget: 100_000 } });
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
});
