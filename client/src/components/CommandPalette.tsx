import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import { useAccounts, useCategories, useTransactions } from "../api/hooks";
import { Icon } from "../lib/icons";
import { useTheme } from "../lib/theme";
import {
  buildCommandSections,
  primaryModShortcut,
  type TransactionFormDraft,
} from "./command-palette/commandItems";
import { buildCategoryHistory } from "./command-palette/smartCategorize";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenAdd: (draft?: TransactionFormDraft) => void;
  onToggleShortcuts: () => void;
}

let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = "none";
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === "block";
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.CSS?.supports?.("overlay", "auto")) &&
    canTransitionDisplay()
  );
}

function isOutsideDialog(clientX: number, clientY: number, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  );
}

/**
 * Laptop-first native <dialog> command palette for fast navigation, account/category
 * jumps, theme toggling, and pre-filled EOD spend entry.
 */
export function CommandPalette({
  open,
  onClose,
  onOpenAdd,
  onToggleShortcuts,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const [theme, setTheme] = useTheme();
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const { data: recentTransactions = [] } = useTransactions({ limit: 200 }, open);

  const categoryHistory = useMemo(
    () => buildCategoryHistory(recentTransactions),
    [recentTransactions]
  );

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pressedOutsideRef = useRef(false);
  const closingRef = useRef(false);

  const titleId = useId();
  const inputId = useId();
  const listId = useId();

  const sections = useMemo(
    () =>
      buildCommandSections({
        query,
        accounts,
        categories,
        categoryHistory,
        theme,
        navigate: (to, state) => navigate(to, state ? { state } : undefined),
        openAdd: onOpenAdd,
        toggleTheme: () => setTheme(theme === "dark" ? "light" : "dark"),
        openShortcuts: onToggleShortcuts,
      }),
    [query, accounts, categories, categoryHistory, theme, navigate, onOpenAdd, setTheme, onToggleShortcuts]
  );

  const flatItems = useMemo(
    () => sections.flatMap((section) => section.items),
    [sections]
  );

  const clampedIndex = flatItems.length === 0 ? -1 : Math.min(activeIndex, flatItems.length - 1);
  const activeOptionId =
    clampedIndex >= 0 ? `${listId}-opt-${flatItems[clampedIndex].id}` : undefined;

  // Reset state and synchronize native modal dialog open/close state.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      closingRef.current = false;
      dialog.removeAttribute("data-closing");
      setQuery("");
      setActiveIndex(0);
      setAnnouncement("");
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
      inputRef.current?.focus();
    } else if (dialog.open) {
      dialog.removeAttribute("data-closing");
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  // Reset highlight to the top match whenever the query changes.
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Keep the highlighted option visible when navigating via arrow keys.
  useEffect(() => {
    if (!open || !activeOptionId) return;
    document.getElementById(activeOptionId)?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeOptionId]);

  // Debounce polite announcements for search result count changes.
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setAnnouncement("");
      return;
    }
    const timer = window.setTimeout(() => {
      const count = flatItems.length;
      setAnnouncement(count === 1 ? "1 command available" : `${count} commands available`);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, query, flatItems.length]);

  const closeWithTransition = useCallback(async () => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open || closingRef.current) return;

    if (!supportsTopLayerExit() || typeof dialog.getAnimations !== "function") {
      if (typeof dialog.close === "function") dialog.close();
      else {
        dialog.removeAttribute("open");
        onClose();
      }
      return;
    }

    closingRef.current = true;
    dialog.setAttribute("data-closing", "");
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => window.setTimeout(resolve, 400)),
      ]);
    }
    if (!dialog.hasAttribute("data-closing")) {
      closingRef.current = false;
      return;
    }
    dialog.removeAttribute("data-closing");
    closingRef.current = false;
    if (dialog.open) dialog.close();
  }, [onClose]);

  const executeItem = useCallback(
    (index: number) => {
      const item = flatItems[index];
      const dialog = dialogRef.current;
      if (!item) return;

      // Close synchronously before running the action so opening AddTransactionSheet
      // or ShortcutCard never stacks two modal dialogs in the top layer.
      if (dialog?.open) {
        dialog.removeAttribute("data-closing");
        if (typeof dialog.close === "function") dialog.close();
        else dialog.removeAttribute("open");
      }
      onClose();
      item.run();
    },
    [flatItems, onClose]
  );

  function handleCancel(event: React.SyntheticEvent<HTMLDialogElement>) {
    if (!supportsTopLayerExit() && typeof dialogRef.current?.getAnimations === "function") {
      event.preventDefault();
      void closeWithTransition();
    }
  }

  function handleDialogKeyDown(event: ReactKeyboardEvent<HTMLDialogElement>) {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      void closeWithTransition();
    }
  }

  function handlePointerDown(event: ReactMouseEvent<HTMLDialogElement>) {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    pressedOutsideRef.current = isOutsideDialog(event.clientX, event.clientY, event.currentTarget);
  }

  function handlePointerUp(event: ReactMouseEvent<HTMLDialogElement>) {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const shouldClose =
      pressedOutsideRef.current &&
      isOutsideDialog(event.clientX, event.clientY, event.currentTarget);
    pressedOutsideRef.current = false;
    if (shouldClose) void closeWithTransition();
  }

  function handleInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      if (event.nativeEvent.isComposing) return;
      event.preventDefault();
      if (flatItems.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
      return;
    }

    if (event.key === "ArrowUp") {
      if (event.nativeEvent.isComposing) return;
      event.preventDefault();
      if (flatItems.length === 0) return;
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      // Guard IME candidate confirmation (including Safari's out-of-order keyCode 229).
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (clampedIndex >= 0) executeItem(clampedIndex);
    }
  }

  let runningIndex = -1;

  return (
    <dialog
      {...({ closedby: "any" } as React.HTMLAttributes<HTMLDialogElement>)}
      ref={dialogRef}
      className="cmd-palette"
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={handleCancel}
      onKeyDown={handleDialogKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <h1 id={titleId} className="visually-hidden">
        Command palette
      </h1>

      <div className="cmd-search-row">
        <span className="cmd-search-icon" aria-hidden="true">
          <Icon name="search" />
        </span>
        <label htmlFor={inputId} className="visually-hidden">
          Search commands, pages, accounts, or enter a quick spend
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open ? activeOptionId : undefined}
          className="cmd-input"
          placeholder="Jump, filter, or type 250 lunch…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleInputKeyDown}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
        />
        {query && (
          <button
            type="button"
            className="cmd-clear-btn"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear command search"
          >
            <Icon name="close" />
          </button>
        )}
        <button
          type="button"
          className="cmd-esc-btn"
          onClick={() => void closeWithTransition()}
          aria-label="Close command palette"
        >
          <kbd aria-hidden="true">Esc</kbd>
        </button>
      </div>

      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div id={listId} className="cmd-list" role="listbox" aria-label="Commands">
        {sections.map((section) => {
          const groupLabelId = `${listId}-group-${section.group.replace(/\s+/g, "-").toLowerCase()}`;
          return (
            <div key={section.group} className="cmd-group" role="group" aria-labelledby={groupLabelId}>
              <div id={groupLabelId} className="cmd-group-label" role="presentation">
                {section.group}
              </div>
              {section.items.map((item) => {
                runningIndex += 1;
                const itemIndex = runningIndex;
                const isActive = itemIndex === clampedIndex;
                return (
                  <div
                    key={item.id}
                    id={`${listId}-opt-${item.id}`}
                    role="option"
                    aria-selected={isActive}
                    className={`cmd-item${isActive ? " active" : ""}`}
                    onMouseMove={() => {
                      if (activeIndex !== itemIndex) setActiveIndex(itemIndex);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => executeItem(itemIndex)}
                  >
                    <span
                      className="cmd-item-icon"
                      aria-hidden="true"
                      style={item.iconColor ? { color: item.iconColor } : undefined}
                    >
                      <Icon name={item.icon} />
                    </span>
                    <span className="cmd-item-copy">
                      <span className="cmd-item-label">{item.label}</span>
                      {item.subtitle && <span className="cmd-item-sub">{item.subtitle}</span>}
                    </span>
                    {item.trailingText && (
                      <span className="cmd-item-meta">{item.trailingText}</span>
                    )}
                    {item.shortcut && (
                      <kbd className="cmd-item-kbd" aria-hidden="true">
                        {item.shortcut}
                      </kbd>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <footer className="cmd-footer">
        <span className="cmd-hint-group">
          <span className="cmd-hint">
            <kbd>↑↓</kbd> Navigate
          </span>
          <span className="cmd-hint">
            <kbd>↵</kbd> Open
          </span>
          <span className="cmd-hint">
            <kbd>{primaryModShortcut("K")}</kbd> Toggle
          </span>
        </span>
        <span className="cmd-tip">Tip: try “250 coffee” or “+5000 salary”</span>
      </footer>
    </dialog>
  );
}
