import { useCallback, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { PillNav } from "./PillNav";
import { SideNav } from "./SideNav";
import { AddTransactionSheet } from "./AddTransactionSheet";
import { useKeyboardNav } from "../lib/useKeyboardNav";
import { ShortcutCard } from "./ShortcutCard";
import { Icon } from "../lib/icons";

export function Layout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [addOpen, setAddOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const openAdd = useCallback(() => setAddOpen(true), []);
  const toggleShortcuts = useCallback(() => setShortcutsOpen((prev) => !prev), []);
  const initial = (user?.name ?? user?.email ?? "S").trim().charAt(0).toUpperCase();

  useKeyboardNav({
    onAddTransaction: openAdd,
    onToggleShortcuts: toggleShortcuts,
  });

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

      <SideNav onAdd={openAdd} />
      <main id="main-content" tabIndex={-1} className="app-content">
        {children}
      </main>
      <PillNav onAdd={openAdd} />
      <AddTransactionSheet open={addOpen} onClose={() => setAddOpen(false)} />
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
