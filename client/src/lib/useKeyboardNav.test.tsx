// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useKeyboardNav } from "./useKeyboardNav";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => mockNavigate };
});

function Harness({
  onAdd,
  onShortcuts,
  onPalette,
}: {
  onAdd: () => void;
  onShortcuts: () => void;
  onPalette: () => void;
}) {
  useKeyboardNav({
    onAddTransaction: onAdd,
    onToggleShortcuts: onShortcuts,
    onToggleCommandPalette: onPalette,
  });
  return <input aria-label="Test field" />;
}

describe("useKeyboardNav", () => {
  beforeEach(() => {
    mockNavigate.mockReset();
  });

  afterEach(() => {
    document.querySelectorAll("dialog").forEach((el) => el.remove());
  });

  it("toggles the command palette with Ctrl+K and Cmd+K even from an input", () => {
    const onPalette = vi.fn();
    const { getByLabelText } = render(
      <MemoryRouter>
        <Harness onAdd={vi.fn()} onShortcuts={vi.fn()} onPalette={onPalette} />
      </MemoryRouter>
    );

    const input = getByLabelText("Test field");
    input.focus();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    fireEvent.keyDown(window, { key: "K", metaKey: true });
    expect(onPalette).toHaveBeenCalledTimes(2);
  });

  it("does not stack the command palette over another open modal dialog", () => {
    const onPalette = vi.fn();
    render(
      <MemoryRouter>
        <Harness onAdd={vi.fn()} onShortcuts={vi.fn()} onPalette={onPalette} />
      </MemoryRouter>
    );

    const sheet = document.createElement("dialog");
    sheet.className = "sheet";
    sheet.setAttribute("open", "");
    document.body.appendChild(sheet);

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(onPalette).not.toHaveBeenCalled();

    sheet.className = "cmd-palette";
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(onPalette).toHaveBeenCalledTimes(1);
  });

  it("keeps Alt+1–5 ignored inside inputs while working outside them", () => {
    const { getByLabelText } = render(
      <MemoryRouter>
        <Harness onAdd={vi.fn()} onShortcuts={vi.fn()} onPalette={vi.fn()} />
      </MemoryRouter>
    );

    const input = getByLabelText("Test field");
    input.focus();
    fireEvent.keyDown(window, { code: "Digit2", altKey: true });
    expect(mockNavigate).not.toHaveBeenCalled();

    input.blur();
    fireEvent.keyDown(window, { code: "Digit2", altKey: true });
    expect(mockNavigate).toHaveBeenCalledWith("/budget");
  });

  it("handles all Alt navigation, add, search, and shortcut-guide bindings", () => {
    const onAdd = vi.fn();
    const onShortcuts = vi.fn();
    const searchSpy = vi.fn();
    window.addEventListener("fincheck:open-search", searchSpy);

    render(
      <MemoryRouter>
        <Harness onAdd={onAdd} onShortcuts={onShortcuts} onPalette={vi.fn()} />
      </MemoryRouter>
    );

    fireEvent.keyDown(window, { code: "Digit1", altKey: true });
    fireEvent.keyDown(window, { code: "Digit3", altKey: true });
    fireEvent.keyDown(window, { code: "Digit4", altKey: true });
    fireEvent.keyDown(window, { code: "Digit5", altKey: true });
    fireEvent.keyDown(window, { code: "KeyT", altKey: true });
    fireEvent.keyDown(window, { code: "KeyF", altKey: true });
    fireEvent.keyDown(window, { code: "Slash", altKey: true });

    expect(mockNavigate).toHaveBeenCalledWith("/");
    expect(mockNavigate).toHaveBeenCalledWith("/transactions");
    expect(mockNavigate).toHaveBeenCalledWith("/accounts");
    expect(mockNavigate).toHaveBeenCalledWith("/settings");
    expect(onAdd).toHaveBeenCalledOnce();
    expect(searchSpy).toHaveBeenCalledOnce();
    expect(onShortcuts).toHaveBeenCalledOnce();

    window.removeEventListener("fincheck:open-search", searchSpy);
  });
});
