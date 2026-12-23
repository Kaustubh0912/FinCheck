import { useCallback, useRef, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { PillNav } from "./PillNav";
import { SideNav } from "./SideNav";
import { AddTransactionSheet } from "./AddTransactionSheet";
import { CommandPalette } from "./CommandPalette";
import type { TransactionFormDraft } from "./command-palette/commandItems";
import { useKeyboardNav } from "../lib/useKeyboardNav";
import { useSwipeNavigation } from "../lib/useSwipeNavigation";
import { ShortcutCard } from "./ShortcutCard";
import { Icon } from "../lib/icons";

export function Layout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const mainRef = useRef<HTMLElement>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addDraft, setAddDraft] = useState<TransactionFormDraft | undefined>();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const openAdd = useCallback((draft?: TransactionFormDraft) => {
    setAddDraft(draft);
    setAddOpen(true);
  }, []);
  const closeAdd = useCallback(() => {
    setAddOpen(false);
    setAddDraft(undefined);
  }, []);
  const toggleShortcuts = useCallback(() => setShortcutsOpen((prev) => !prev), []);
  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);
  const togglePalette = useCallback(() => setPaletteOpen((prev) => !prev), []);
  const initial = (user?.name ?? user?.email ?? "S").trim().charAt(0).toUpperCase();

  useKeyboardNav({
    onAddTransaction: openAdd,
    onToggleShortcuts: toggleShortcuts,
    onToggleCommandPalette: togglePalette,
  });
  useSwipeNavigation(mainRef);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to content
      </a>

      <header className="mobile-topbar">
        <NavLink to="/" end className="mobile-brand">
          <span className="mobile-brand-logo" aria-hidden="true">
            <Icon name="rupee" />
          </span>
          <span className="mobile-brand-word serif">FinCheck</span>
        </NavLink>
        <NavLink to="/settings" className="mobile-settings-link" aria-label="Settings">
          <span className="mobile-avatar" aria-hidden="true">
            {initial}
          </span>
          <span className="mobile-settings-text">Settings</span>
        </NavLink>
      </header>

      <SideNav onAdd={() => openAdd()} onOpenPalette={openPalette} />
      <main id="main-content" ref={mainRef} tabIndex={-1} className="app-content">
        {children}
      </main>
      <PillNav onAdd={() => openAdd()} />
      <AddTransactionSheet open={addOpen} initialValues={addDraft} onClose={closeAdd} />
      <CommandPalette
        open={paletteOpen}
        onClose={closePalette}
        onOpenAdd={openAdd}
        onToggleShortcuts={toggleShortcuts}
      />
      <ShortcutCard open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <button
        type="button"
        className="shortcut-trigger"
        onClick={toggleShortcuts}
        aria-label="Keyboard shortcuts"
        title="Keyboard shortcuts (Alt + /)"
      >
        <Icon name="keyboard" />
      </button>
    </div>
  );
}
