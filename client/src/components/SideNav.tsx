import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Icon } from "../lib/icons";
import { primaryModShortcut } from "./command-palette/commandItems";

const items = [
  { to: "/", name: "home", label: "Home" },
  { to: "/budget", name: "invest", label: "Budget" },
  { to: "/transactions", name: "activity", label: "Activity" },
  { to: "/accounts", name: "wallet", label: "Accounts" },
  { to: "/settings", name: "settings", label: "Settings" },
];

/** Persistent left rail shown on desktop in place of the mobile top bar and bottom dock. */
export function SideNav({
  onAdd,
  onOpenPalette,
}: {
  onAdd: () => void;
  onOpenPalette: () => void;
}) {
  const { user } = useAuth();
  const initial = (user?.name ?? user?.email ?? "?").trim().charAt(0).toUpperCase();
  const paletteShortcut = primaryModShortcut("K");

  return (
    <aside className="sidenav">
      <div className="sidenav-brand">
        <span className="sidenav-logo" aria-hidden="true">
          <Icon name="rupee" />
        </span>
        <span className="sidenav-word serif">FinCheck</span>
      </div>

      <button type="button" className="sidenav-add" onClick={onAdd}>
        <Icon name="plus" />
        <span>Add transaction</span>
        <kbd className="sidenav-kbd" aria-hidden="true">Alt+T</kbd>
      </button>

      <button
        type="button"
        className="sidenav-search"
        onClick={onOpenPalette}
        aria-label={`Search or jump (${paletteShortcut})`}
      >
        <span className="sidenav-search-main">
          <Icon name="search" aria-hidden="true" />
          <span>Search or jump…</span>
        </span>
        <kbd className="sidenav-search-kbd" aria-hidden="true">{paletteShortcut}</kbd>
      </button>

      <nav className="sidenav-links" aria-label="Primary">
        {items.map(({ to, name, label }) => (
          <NavLink key={to} to={to} end={to === "/"} className="sidenav-link">
            <Icon name={name} className="sidenav-link-icon" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {user && (
        <NavLink to="/settings" className="sidenav-foot">
          <span className="sidenav-avatar" aria-hidden="true">{initial}</span>
          <span className="sidenav-user">
            <span className="sidenav-user-name">{user.name || "Account"}</span>
            <span className="sidenav-user-mail">{user.email}</span>
          </span>
        </NavLink>
      )}
    </aside>
  );
}
