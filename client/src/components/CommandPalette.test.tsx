// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CommandPalette } from "./CommandPalette";

const mockNavigate = vi.fn();
const mockSetTheme = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock("../lib/theme", () => ({
  useTheme: () => ["light", mockSetTheme] as const,
}));

vi.mock("../api/hooks", () => ({
  useAccounts: () => ({
    data: [
      {
        id: "acc-1",
        name: "HDFC Savings",
        type: "bank",
        openingBalance: 0,
        goalTarget: null,
        color: "teal",
        icon: "bank",
        archived: false,
        createdAt: "",
        balance: 500_000,
        order: 0,
      },
    ],
  }),
  useCategories: () => ({
    data: [{ id: "cat-1", name: "Food", kind: "expense", color: "orange", icon: "utensils" }],
  }),
  useTransactions: () => ({
    data: [
      {
        id: "txn-prev",
        type: "expense",
        amount: 12_000,
        date: "2026-12-20T10:00:00Z",
        note: "Corner Bakery",
        fromAccountId: "acc-1",
        toAccountId: null,
        categoryId: "cat-1",
        fromAccount: null,
        toAccount: null,
        category: null,
        createdAt: "",
      },
    ],
  }),
}));

describe("CommandPalette", () => {
  const originalShowModal = HTMLDialogElement.prototype.showModal;
  const originalClose = HTMLDialogElement.prototype.close;

  beforeEach(() => {
    mockNavigate.mockReset();
    mockSetTheme.mockReset();

    // jsdom does not fully implement native modal top-layer APIs.
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
      if (!this.hasAttribute("open")) return;
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  });

  afterEach(() => {
    HTMLDialogElement.prototype.showModal = originalShowModal;
    HTMLDialogElement.prototype.close = originalClose;
    vi.useRealTimers();
  });

  it("opens as a modal dialog, focuses the combobox, and navigates items with Arrow keys", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onOpenAdd = vi.fn();

    render(
      <MemoryRouter>
        <CommandPalette
          open
          onClose={onClose}
          onOpenAdd={onOpenAdd}
          onToggleShortcuts={vi.fn()}
        />
      </MemoryRouter>
    );

    const input = screen.getByRole("combobox");
    expect(input).toHaveFocus();

    const firstId = input.getAttribute("aria-activedescendant");
    expect(firstId).toContain("action-add-expense");

    await user.keyboard("{ArrowDown}");
    expect(input.getAttribute("aria-activedescendant")).toContain("action-add-income");

    await user.keyboard("{ArrowUp}");
    expect(input.getAttribute("aria-activedescendant")).toBe(firstId);

    await user.keyboard("{Enter}");
    expect(onClose).toHaveBeenCalled();
    expect(onOpenAdd).toHaveBeenCalledWith({ type: "expense" });
  });

  it("ignores IME-confirming Enter keystrokes before executing the active item", () => {
    const onOpenAdd = vi.fn();
    render(
      <MemoryRouter>
        <CommandPalette
          open
          onClose={vi.fn()}
          onOpenAdd={onOpenAdd}
          onToggleShortcuts={vi.fn()}
        />
      </MemoryRouter>
    );

    const input = screen.getByRole("combobox");
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onOpenAdd).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(onOpenAdd).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onOpenAdd).toHaveBeenCalledWith({ type: "expense" });
  });

  it("parses quick spend input and announces filtered count politely", async () => {
    vi.useFakeTimers();
    const onOpenAdd = vi.fn();
    render(
      <MemoryRouter>
        <CommandPalette
          open
          onClose={vi.fn()}
          onOpenAdd={onOpenAdd}
          onToggleShortcuts={vi.fn()}
        />
      </MemoryRouter>
    );

    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "350 food" } });

    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(screen.getByRole("status")).toHaveTextContent(/command/i);
    expect(screen.getByText("Add expense: ₹350")).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onOpenAdd).toHaveBeenCalledWith({
      type: "expense",
      amount: "350",
      note: "food",
      categoryId: "cat-1",
    });
  });

  it("shows transparent history and keyword category suggestions while typing", () => {
    const onOpenAdd = vi.fn();
    render(
      <MemoryRouter>
        <CommandPalette
          open
          onClose={vi.fn()}
          onOpenAdd={onOpenAdd}
          onToggleShortcuts={vi.fn()}
        />
      </MemoryRouter>
    );

    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "250 swiggy" } });
    expect(screen.getByText(/Food \(suggested\)/)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "120 corner bakery" } });
    expect(screen.getByText(/Food \(from history\)/)).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onOpenAdd).toHaveBeenCalledWith({
      type: "expense",
      amount: "120",
      note: "corner bakery",
      categoryId: "cat-1",
    });
  });

  it("closes via Ctrl+K, visible close button, and clears search with the clear button", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <MemoryRouter>
        <CommandPalette
          open
          onClose={onClose}
          onOpenAdd={vi.fn()}
          onToggleShortcuts={vi.fn()}
        />
      </MemoryRouter>
    );

    const input = screen.getByRole("combobox");
    await user.type(input, "budget");
    await user.click(screen.getByRole("button", { name: "Clear command search" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();

    fireEvent.keyDown(input, { key: "k", ctrlKey: true });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("navigates to Activity with query when selecting the fallback search item", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <MemoryRouter>
        <CommandPalette
          open
          onClose={onClose}
          onOpenAdd={vi.fn()}
          onToggleShortcuts={vi.fn()}
        />
      </MemoryRouter>
    );

    const input = screen.getByRole("combobox");
    await user.type(input, "zomato");
    await user.click(screen.getByText("Search Activity for “zomato”"));

    expect(onClose).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith("/transactions?q=zomato", undefined);
  });

  it("supports close button, hover selection, and backdrop pointer fallback dismissal", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <MemoryRouter>
        <CommandPalette
          open
          onClose={onClose}
          onOpenAdd={vi.fn()}
          onToggleShortcuts={vi.fn()}
        />
      </MemoryRouter>
    );

    const input = screen.getByRole("combobox");
    const incomeOption = screen.getByRole("option", { name: /Add income/i });
    fireEvent.mouseMove(incomeOption);
    expect(input.getAttribute("aria-activedescendant")).toContain("action-add-income");

    const dialog = document.querySelector("dialog.cmd-palette")!;
    Object.defineProperty(dialog, "getBoundingClientRect", {
      value: () => ({ left: 100, right: 500, top: 100, bottom: 400 }),
    });
    // Press inside, release outside should not dismiss.
    fireEvent.pointerDown(dialog, { clientX: 200, clientY: 200 });
    fireEvent.pointerUp(dialog, { clientX: 20, clientY: 20 });
    expect(onClose).not.toHaveBeenCalled();

    // Press and release outside dismisses.
    fireEvent.pointerDown(dialog, { clientX: 20, clientY: 20 });
    fireEvent.pointerUp(dialog, { clientX: 20, clientY: 20 });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Re-render open and dismiss via visible Esc button.
    onClose.mockClear();
    dialog.setAttribute("open", "");
    await user.click(screen.getByRole("button", { name: "Close command palette" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
