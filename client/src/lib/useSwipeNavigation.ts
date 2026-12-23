import { useEffect, type RefObject } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getTabIndex, MOBILE_TAB_ROUTES, navigateWithSlide } from "./navigation";

const EDGE_GUARD_PX = 20;
const AXIS_LOCK_DISTANCE_PX = 10;
const MAX_PREVIEW_DRAG_PX = 96;
const MAX_EDGE_RESIST_PX = 24;
const COMMIT_MAX_DISTANCE_PX = 72;
const COMMIT_VIEWPORT_RATIO = 0.22;
const FLICK_MIN_DISTANCE_PX = 36;
const FLICK_MAX_DURATION_MS = 350;
const FLICK_MIN_VELOCITY = 0.45; // px/ms

function isScrollableX(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.scrollWidth <= el.clientWidth + 2) return false;
  const overflowX = getComputedStyle(el).overflowX;
  return overflowX === "auto" || overflowX === "scroll";
}

function shouldIgnoreTouchStart(target: EventTarget | null, clientX: number, boundary: HTMLElement): boolean {
  if (clientX < EDGE_GUARD_PX || clientX > window.innerWidth - EDGE_GUARD_PX) return true;
  if (document.querySelector("dialog[open]")) return true;

  let el = target instanceof Element ? target : null;
  while (el && el !== boundary) {
    if (el.matches('input, textarea, select, [contenteditable="true"]')) return true;
    if (isScrollableX(el)) return true;
    el = el.parentElement;
  }
  return false;
}

/**
 * Enables horizontal swipe gestures on mobile viewports (<960px) to step through
 * primary PillNav tabs with tactile drag feedback and directional slide transitions.
 */
export function useSwipeNavigation(containerRef: RefObject<HTMLElement>) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const tabIndex = getTabIndex(pathname);
    if (tabIndex === -1) return;

    const mobileQuery = window.matchMedia?.("(max-width: 959px)");
    const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");

    let active = false;
    let axis: "pending" | "horizontal" | "vertical" = "pending";
    let startX = 0;
    let startY = 0;
    let lastDx = 0;
    let startTime = 0;
    let resetTimer: number | undefined;

    const clearSnapTransition = () => {
      if (resetTimer !== undefined) {
        window.clearTimeout(resetTimer);
        resetTimer = undefined;
      }
      el.style.transition = "";
      el.style.transform = "";
    };

    const snapBack = () => {
      if (!el.style.transform) return;
      if (reducedMotionQuery?.matches) {
        clearSnapTransition();
        return;
      }
      el.style.transition = "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)";
      el.style.transform = "translate3d(0, 0, 0)";
      const onEnd = () => {
        el.removeEventListener("transitionend", onEnd);
        clearSnapTransition();
      };
      el.addEventListener("transitionend", onEnd);
      resetTimer = window.setTimeout(onEnd, 240);
    };

    const onTouchStart = (event: TouchEvent) => {
      if (mobileQuery && !mobileQuery.matches) return;
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (shouldIgnoreTouchStart(event.target, touch.clientX, el)) return;

      clearSnapTransition();
      active = true;
      axis = "pending";
      startX = touch.clientX;
      startY = touch.clientY;
      lastDx = 0;
      startTime = performance.now();
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!active) return;
      if (event.touches.length !== 1) {
        active = false;
        snapBack();
        return;
      }
      const touch = event.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (axis === "pending") {
        if (Math.hypot(dx, dy) < AXIS_LOCK_DISTANCE_PX) return;
        if (Math.abs(dy) >= Math.abs(dx) * 1.1) {
          axis = "vertical";
          active = false;
          return;
        }
        if (Math.abs(dx) > Math.abs(dy) * 1.35) {
          axis = "horizontal";
        } else {
          return;
        }
      }

      if (axis === "horizontal") {
        if (event.cancelable) event.preventDefault();
        lastDx = dx;
        if (reducedMotionQuery?.matches) return;

        const hasTarget =
          (dx < 0 && tabIndex < MOBILE_TAB_ROUTES.length - 1) ||
          (dx > 0 && tabIndex > 0);
        const rawOffset = hasTarget ? dx * 0.35 : dx * 0.12;
        const limit = hasTarget ? MAX_PREVIEW_DRAG_PX : MAX_EDGE_RESIST_PX;
        const clamped = Math.max(-limit, Math.min(limit, rawOffset));
        el.style.transform = `translate3d(${clamped}px, 0, 0)`;
      }
    };

    const onTouchEnd = () => {
      if (!active) return;
      const wasHorizontal = axis === "horizontal";
      const dx = lastDx;
      const elapsed = Math.max(1, performance.now() - startTime);
      active = false;
      axis = "pending";
      lastDx = 0;

      if (!wasHorizontal) return;

      const absDx = Math.abs(dx);
      const velocity = absDx / elapsed;
      const distanceThreshold = Math.min(COMMIT_MAX_DISTANCE_PX, window.innerWidth * COMMIT_VIEWPORT_RATIO);
      const isSwipe =
        absDx >= distanceThreshold ||
        (absDx >= FLICK_MIN_DISTANCE_PX && elapsed <= FLICK_MAX_DURATION_MS && velocity >= FLICK_MIN_VELOCITY);

      if (!isSwipe) {
        snapBack();
        return;
      }

      if (dx < 0 && tabIndex < MOBILE_TAB_ROUTES.length - 1) {
        clearSnapTransition();
        navigateWithSlide(navigate, pathname, MOBILE_TAB_ROUTES[tabIndex + 1], "slide-forward");
      } else if (dx > 0 && tabIndex > 0) {
        clearSnapTransition();
        navigateWithSlide(navigate, pathname, MOBILE_TAB_ROUTES[tabIndex - 1], "slide-backward");
      } else {
        snapBack();
      }
    };

    const onTouchCancel = () => {
      active = false;
      axis = "pending";
      lastDx = 0;
      snapBack();
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchCancel, { passive: true });

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchCancel);
      clearSnapTransition();
    };
  }, [containerRef, pathname, navigate]);
}
