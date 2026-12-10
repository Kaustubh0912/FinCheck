import { NavLink } from "react-router-dom";
import { Icon } from "../lib/icons";

const items = [
  { to: "/", name: "home", label: "Home" },
  { to: "/budget", name: "invest", label: "Budget" },
  { to: "/transactions", name: "activity", label: "Activity" },
  { to: "/accounts", name: "wallet", label: "Accounts" },
  { to: "/settings", name: "settings", label: "Settings" },
];

export function PillNav({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="mobile-nav-wrap">
      <button type="button" className="mobile-add-btn" onClick={onAdd} aria-label="Add transaction">
        <Icon name="plus" />
        <span>Add transaction</span>
      </button>

      <nav className="pillnav" aria-label="Primary">
        <div className="pillnav-inner">
          {items.map(({ to, name, label }) => (
            <NavLink key={to} to={to} end={to === "/"} className="pillnav-item">
              <Icon name={name} className="pillnav-icon" />
              <span className="pillnav-label">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
