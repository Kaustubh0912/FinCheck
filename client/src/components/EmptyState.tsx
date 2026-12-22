import { Link } from "react-router-dom";
import { Icon } from "../lib/icons";

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}

/** Editorial empty-state panel shared across pages and drill-down views. */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="empty-state-card">
      <div className="empty-state-icon" aria-hidden="true">
        <Icon name={icon} />
      </div>
      <h3 className="empty-state-title serif">{title}</h3>
      <p className="empty-state-desc muted">{description}</p>
      {actionLabel && (actionTo || onAction) && (
        <div className="empty-state-actions">
          {actionTo ? (
            <Link to={actionTo} className="btn btn-pill">
              {actionLabel}
            </Link>
          ) : (
            <button type="button" className="btn btn-pill" onClick={onAction}>
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
