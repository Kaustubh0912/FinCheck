import type { DragEvent } from "react";
import { resolveThemeColor } from "../../lib/colors";
import { formatMoney } from "../../lib/format";
import { Icon } from "../../lib/icons";
import type { Account } from "../../lib/types";
import type { DragIndicatorState } from "./useAccountReorder";

interface GoalAccountCardProps {
  account: Account;
  currency: string;
  dragState: DragIndicatorState;
  onEdit: (account: Account) => void;
  onGoalAction: (goal: Account, mode: "add" | "withdraw") => void;
  onDragStart: (event: DragEvent, id: string) => void;
  onDragOver: (event: DragEvent, id: string) => void;
  onDragEnd: () => void;
}

export function GoalAccountCard({
  account,
  currency,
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

  return (
    <div
      className="goal-card"
      draggable
      onDragStart={(event) => onDragStart(event, account.id)}
      onDragOver={(event) => onDragOver(event, account.id)}
      onDragEnd={onDragEnd}
      style={{
        opacity: dragState.isDragged ? 0.5 : 1,
        borderTop: dragState.dropEdge === "top" ? "2px solid var(--accent)" : "none",
        borderBottom: dragState.dropEdge === "bottom" ? "2px solid var(--accent)" : "none",
        position: "relative",
        cursor: "grab",
      }}
    >
      <button
        className="goal-info"
        onClick={() => onEdit(account)}
        style={{ background: "none", border: "none", padding: 0, cursor: "grab", textAlign: "left", width: "100%" }}
      >
        <div className="goal-name-wrap">
          <span
            className="account-icon"
            style={{
              background: `color-mix(in srgb, ${color} 13%, transparent)`,
              color,
              width: 32,
              height: 32,
              borderRadius: 8,
            }}
          >
            <Icon name={account.icon} />
          </span>
          <span className="goal-name">{account.name}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="goal-pct">{Math.round(progress)}%</span>
          <span style={{ color: "var(--faint)" }}><Icon name="grip-vertical" /></span>
        </div>
      </button>
      <div className="goal-track">
        <div className="goal-fill" style={{ width: `${progress}%`, background: color }} />
      </div>
      <div className="goal-meta">
        <span>{formatMoney(account.balance, currency)} saved</span>
        <span className="goal-amt">Target: {formatMoney(target, currency)}</span>
      </div>
      <div className="row gap" style={{ marginTop: 4 }}>
        <button className="btn btn-pill sm grow" onClick={() => onGoalAction(account, "add")}>
          <Icon name="plus" /> Contribute
        </button>
        <button className="btn btn-pill sm" onClick={() => onGoalAction(account, "withdraw")}>
          Withdraw
        </button>
      </div>
    </div>
  );
}
