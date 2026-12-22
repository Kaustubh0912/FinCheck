import type { DragEvent } from "react";
import { resolveThemeColor } from "../../lib/colors";
import { formatMoney } from "../../lib/format";
import { Icon } from "../../lib/icons";
import type { Account } from "../../lib/types";
import type { DragIndicatorState } from "./useAccountReorder";

interface AccountRowCardProps {
  account: Account;
  dragState: DragIndicatorState;
  onEdit: (account: Account) => void;
  onDragStart: (event: DragEvent, id: string) => void;
  onDragOver: (event: DragEvent, id: string) => void;
  onDragEnd: () => void;
}

export function AccountRowCard({
  account,
  dragState,
  onEdit,
  onDragStart,
  onDragOver,
  onDragEnd,
}: AccountRowCardProps) {
  const color = resolveThemeColor(account.color);
  const classes = [
    "account-drag-row",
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
      <button type="button" className="account-card" onClick={() => onEdit(account)}>
        <span
          className="account-icon"
          aria-hidden="true"
          style={{
            background: `color-mix(in srgb, ${color} 14%, transparent)`,
            color,
          }}
        >
          <Icon name={account.icon} />
        </span>
        <span className="account-info">
          <span className="account-name">{account.name}</span>
          <span className="account-type">{account.type}</span>
        </span>
        <span className={`account-balance ${account.balance < 0 ? "amt-expense" : ""}`}>
          {formatMoney(account.balance)}
        </span>
      </button>
      <div className="account-grip" aria-hidden="true">
        <Icon name="grip-vertical" />
      </div>
    </div>
  );
}
