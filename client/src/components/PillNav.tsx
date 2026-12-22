import { NavLink } from "react-router-dom";
import { Icon } from "../lib/icons";

const leftItems = [
  { to: "/", name: "home", label: "Home" },
  { to: "/budget", name: "invest", label: "Budget" },
];

const rightItems = [
  { to: "/transactions", name: "activity", label: "Activity" },
  { to: "/accounts", name: "wallet", label: "Accounts" },
];

/** Mobile bottom dock with a centered primary Add action (Settings lives in the mobile top bar). */
export function PillNav({ onAdd }: { onAdd: () => void }) {
  return (
    <nav className="pillnav" aria-label="Primary">
      <div className="pillnav-inner">
        {leftItems.map(({ to, name, label }) => (
          <NavLink key={to} to={to} end={to === "/"} className="pillnav-item">
            <Icon name={name} className="pillnav-icon" />
            <span className="pillnav-label">{label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          className="pillnav-add"
          onClick={onAdd}
          aria-label="Add transaction"
        >
          <span className="pillnav-add-circle" aria-hidden="true">
            <Icon name="plus" />
          </span>
          <span className="pillnav-label">Add</span>
        </button>

        {rightItems.map(({ to, name, label }) => (
          <NavLink key={to} to={to} end={to === "/"} className="pillnav-item">
            <Icon name={name} className="pillnav-icon" />
            <span className="pillnav-label">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
