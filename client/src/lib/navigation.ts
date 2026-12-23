import { flushSync } from "react-dom";
import type { NavigateFunction } from "react-router-dom";

/** Primary mobile tab order matching PillNav (Settings lives in the mobile top bar). */
export const MOBILE_TAB_ROUTES = ["/", "/budget", "/transactions", "/accounts"] as const;

export type SlideDirection = "slide-forward" | "slide-backward";

export function normalizeTabPath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export function getTabIndex(pathname: string): number {
  const normalized = normalizeTabPath(pathname);
  return MOBILE_TAB_ROUTES.indexOf(normalized as (typeof MOBILE_TAB_ROUTES)[number]);
}

export function getSlideDirection(fromPath: string, toPath: string): SlideDirection | null {
  const fromIdx = getTabIndex(fromPath);
  const toIdx = getTabIndex(toPath);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return null;
  return toIdx > fromIdx ? "slide-forward" : "slide-backward";
}

function isMobileLayout(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(max-width: 959px)").matches);
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

function triggerFallbackSlide(direction: SlideDirection) {
  const main = document.getElementById("main-content");
  if (!main) return;
  main.classList.remove("page-slide-forward", "page-slide-backward");
  // Force reflow so rapid consecutive swipes replay the directional entrance.
  void main.offsetWidth;
  const cls = direction === "slide-forward" ? "page-slide-forward" : "page-slide-backward";
  main.classList.add(cls);
  const cleanup = () => {
    main.classList.remove(cls);
    main.removeEventListener("animationend", cleanup);
  };
  main.addEventListener("animationend", cleanup);
  window.setTimeout(cleanup, 450);
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: { update: () => void; types: string[] }) => unknown;
};

/**
 * Navigate between primary mobile tabs using View Transitions with directional types
 * when supported, falling back to a lightweight CSS slide animation otherwise.
 */
export function navigateWithSlide(
  navigate: NavigateFunction,
  fromPath: string,
  toPath: string,
  explicitDirection?: SlideDirection | null
): void {
  const direction = explicitDirection === undefined ? getSlideDirection(fromPath, toPath) : explicitDirection;
  const shouldAnimate = direction !== null && isMobileLayout() && !prefersReducedMotion();

  const performUpdate = () => {
    flushSync(() => {
      navigate(toPath);
    });
    if (isMobileLayout()) {
      window.scrollTo(0, 0);
    }
  };

  if (!shouldAnimate) {
    navigate(toPath);
    if (direction !== null && isMobileLayout()) {
      window.scrollTo(0, 0);
    }
    return;
  }

  const doc = document as ViewTransitionDocument;
  if (typeof doc.startViewTransition === "function") {
    try {
      doc.startViewTransition({
        update: performUpdate,
        types: [direction],
      });
      return;
    } catch {
      // Older Safari/Chromium implementations accept only a callback function.
    }
  }

  performUpdate();
  triggerFallbackSlide(direction);
}
