import type { MouseEvent } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "../lib/icons";
import { navigateWithSlide } from "../lib/navigation";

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
  const { pathname } = useLocation();
  const navigate = useNavigate();

  function handleTabClick(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey
    ) {
      return;
    }
    if (pathname === to) return;
    event.preventDefault();
    navigateWithSlide(navigate, pathname, to);
  }

  return (
    <nav className="pillnav" aria-label="Primary">
      <div className="pillnav-inner">
        {leftItems.map(({ to, name, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className="pillnav-item"
            onClick={(e) => handleTabClick(e, to)}
          >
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
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className="pillnav-item"
            onClick={(e) => handleTabClick(e, to)}
          >
            <Icon name={name} className="pillnav-icon" />
            <span className="pillnav-label">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
