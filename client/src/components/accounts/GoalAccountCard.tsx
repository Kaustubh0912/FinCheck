import type { DragEvent } from "react";
import { resolveThemeColor } from "../../lib/colors";
import { formatMoney } from "../../lib/format";
import { Icon } from "../../lib/icons";
import type { Account } from "../../lib/types";
import type { DragIndicatorState } from "./useAccountReorder";

interface GoalAccountCardProps {
  account: Account;
  dragState: DragIndicatorState;
  onEdit: (account: Account) => void;
  onGoalAction: (goal: Account, mode: "add" | "withdraw") => void;
  onDragStart: (event: DragEvent, id: string) => void;
  onDragOver: (event: DragEvent, id: string) => void;
  onDragEnd: () => void;
}

export function GoalAccountCard({
  account,
  dragState,
  onEdit,
  onGoalAction,
  onDragStart,
  onDragOver,
  onDragEnd,
}: GoalAccountCardProps) {
  const target = account.goalTarget || 1;
  const progress = Math.min(100, Math.max(0, (account.balance / target) * 100));
  const color = resolveThemeColor(account.color);
  const classes = [
    "goal-card",
    dragState.isDragged ? "dragging" : "",
    dragState.dropEdge === "top" ? "drop-top" : "",
    dragState.dropEdge === "bottom" ? "drop-bottom" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={classes}
      draggable
      onDragStart={(event) => onDragStart(event, account.id)}
      onDragOver={(event) => onDragOver(event, account.id)}
      onDragEnd={onDragEnd}
    >
      <button type="button" className="goal-info-btn" onClick={() => onEdit(account)}>
        <span className="goal-name-wrap">
          <span
            className="account-icon sm"
            aria-hidden="true"
            style={{
              background: `color-mix(in srgb, ${color} 14%, transparent)`,
              color,
            }}
          >
            <Icon name={account.icon} />
          </span>
          <span className="goal-name">{account.name}</span>
        </span>
        <span className="goal-pct-group">
          <span className="goal-pct">{Math.round(progress)}%</span>
          <span className="goal-grip" aria-hidden="true">
            <Icon name="grip-vertical" />
          </span>
        </span>
      </button>
      <div className="goal-track" aria-hidden="true">
        <div className="goal-fill" style={{ width: `${progress}%`, background: color }} />
      </div>
      <div className="goal-meta">
        <span>{formatMoney(account.balance)} saved</span>
        <span className="goal-amt">Target: {formatMoney(target)}</span>
      </div>
      <div className="goal-actions">
        <button type="button" className="btn btn-pill sm grow" onClick={() => onGoalAction(account, "add")}>
          <Icon name="plus" /> Contribute
        </button>
        <button type="button" className="btn btn-pill sm" onClick={() => onGoalAction(account, "withdraw")}>
          Withdraw
        </button>
      </div>
    </div>
  );
}
