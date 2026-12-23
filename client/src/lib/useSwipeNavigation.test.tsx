// @vitest-environment jsdom
import { useRef } from "react";
import { fireEvent, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getSlideDirection,
  getTabIndex,
  navigateWithSlide,
  normalizeTabPath,
} from "./navigation";
import { useSwipeNavigation } from "./useSwipeNavigation";

const mockNavigate = vi.fn();
let mockPathname = "/";

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: mockPathname }),
  };
});

function SwipeHarness({ children }: { children?: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useSwipeNavigation(ref);
  return (
    <main id="main-content" ref={ref}>
      {children}
    </main>
  );
}

function makeTouchEvent(type: string, x: number, y: number, target: EventTarget) {
  const touch = { clientX: x, clientY: y };
  const event = new Event(type, { bubbles: true, cancelable: true }) as unknown as TouchEvent;
  Object.defineProperty(event, "touches", {
    value: type === "touchend" || type === "touchcancel" ? [] : [touch],
  });
  Object.defineProperty(event, "target", { value: target });
  return event;
}

function swipe(el: Element, startX: number, startY: number, endX: number, endY: number) {
  el.dispatchEvent(makeTouchEvent("touchstart", startX, startY, el));
  el.dispatchEvent(makeTouchEvent("touchmove", (startX + endX) / 2, (startY + endY) / 2, el));
  el.dispatchEvent(makeTouchEvent("touchmove", endX, endY, el));
  el.dispatchEvent(makeTouchEvent("touchend", endX, endY, el));
}

describe("navigation helpers", () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    Object.defineProperty(window, "scrollTo", { value: vi.fn(), writable: true });
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: query.includes("max-width: 959px"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
  });

  it("computes tab indices and directional slide types across PillNav routes", () => {
    expect(normalizeTabPath("/budget/")).toBe("/budget");
    expect(getTabIndex("/")).toBe(0);
    expect(getTabIndex("/budget")).toBe(1);
    expect(getTabIndex("/transactions")).toBe(2);
    expect(getTabIndex("/accounts")).toBe(3);
    expect(getTabIndex("/settings")).toBe(-1);

    expect(getSlideDirection("/", "/budget")).toBe("slide-forward");
    expect(getSlideDirection("/transactions", "/budget")).toBe("slide-backward");
    expect(getSlideDirection("/budget", "/budget")).toBeNull();
    expect(getSlideDirection("/", "/settings")).toBeNull();
  });

  it("uses View Transitions when available and falls back to directional CSS class", () => {
    const startViewTransition = vi.fn(({ update }: { update: () => void; types: string[] }) => {
      update();
    });
    Object.defineProperty(document, "startViewTransition", {
      value: startViewTransition,
      configurable: true,
    });

    navigateWithSlide(mockNavigate, "/", "/budget");
    expect(startViewTransition).toHaveBeenCalledWith(
      expect.objectContaining({ types: ["slide-forward"] })
    );
    expect(mockNavigate).toHaveBeenCalledWith("/budget");

    // Fallback path when startViewTransition is absent.
    Object.defineProperty(document, "startViewTransition", {
      value: undefined,
      configurable: true,
    });
    const { container } = render(
      <MemoryRouter>
        <SwipeHarness />
      </MemoryRouter>
    );
    const main = container.querySelector("#main-content")!;
    navigateWithSlide(mockNavigate, "/budget", "/");
    expect(main.classList.contains("page-slide-backward")).toBe(true);
    fireEvent.animationEnd(main);
    expect(main.classList.contains("page-slide-backward")).toBe(false);
  });
});

describe("useSwipeNavigation", () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    mockPathname = "/";
    Object.defineProperty(window, "innerWidth", { value: 390, writable: true });
    Object.defineProperty(window, "scrollTo", { value: vi.fn(), writable: true });
    Object.defineProperty(document, "startViewTransition", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: query.includes("max-width: 959px"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
  });

  afterEach(() => {
    document.querySelectorAll("dialog").forEach((el) => el.remove());
  });

  it("navigates forward on right-to-left swipe and backward on left-to-right swipe", () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <SwipeHarness />
      </MemoryRouter>
    );
    const main = container.querySelector("#main-content")!;

    swipe(main, 300, 300, 140, 305);
    expect(mockNavigate).toHaveBeenCalledWith("/budget");

    // Swiping left-to-right on Home does not navigate past index 0.
    mockNavigate.mockClear();
    swipe(main, 120, 300, 280, 305);
    expect(mockNavigate).not.toHaveBeenCalled();

    // Advance through Budget -> Activity -> Accounts and back.
    mockPathname = "/accounts";
    rerender(
      <MemoryRouter>
        <SwipeHarness />
      </MemoryRouter>
    );
    swipe(main, 300, 300, 120, 305);
    expect(mockNavigate).not.toHaveBeenCalled();

    swipe(main, 120, 300, 280, 302);
    expect(mockNavigate).toHaveBeenCalledWith("/transactions");
  });

  it("ignores edge gestures, vertical scrolls, short drags, inputs, dialogs, and Settings", () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <SwipeHarness>
          <input aria-label="Note" />
          <div className="hscroll" />
        </SwipeHarness>
      </MemoryRouter>
    );
    const main = container.querySelector("#main-content")!;
    const input = container.querySelector("input")!;

    // Outer 20px edge guard preserves OS back gesture.
    swipe(main, 10, 300, 220, 300);
    expect(mockNavigate).not.toHaveBeenCalled();

    // Vertical scroll gesture.
    swipe(main, 220, 200, 200, 420);
    expect(mockNavigate).not.toHaveBeenCalled();

    // Short horizontal drag below threshold.
    swipe(main, 200, 300, 175, 300);
    expect(mockNavigate).not.toHaveBeenCalled();

    // Input element touch.
    input.dispatchEvent(makeTouchEvent("touchstart", 250, 300, input));
    input.dispatchEvent(makeTouchEvent("touchmove", 100, 300, input));
    input.dispatchEvent(makeTouchEvent("touchend", 100, 300, input));
    expect(mockNavigate).not.toHaveBeenCalled();

    // Open modal dialog blocks background swipes.
    const dlg = document.createElement("dialog");
    dlg.setAttribute("open", "");
    document.body.appendChild(dlg);
    swipe(main, 300, 300, 120, 300);
    expect(mockNavigate).not.toHaveBeenCalled();
    dlg.remove();

    // Settings is outside PillNav tabs.
    mockPathname = "/settings";
    rerender(
      <MemoryRouter>
        <SwipeHarness />
      </MemoryRouter>
    );
    swipe(main, 300, 300, 120, 300);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("does not intercept swipes on desktop viewports", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
    const { container } = render(
      <MemoryRouter>
        <SwipeHarness />
      </MemoryRouter>
    );
    const main = container.querySelector("#main-content")!;
    swipe(main, 300, 300, 120, 300);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
