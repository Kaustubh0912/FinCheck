import type { DragEvent } from "react";
import { resolveThemeColor } from "../../lib/colors";
import { formatMoney } from "../../lib/format";
import { Icon } from "../../lib/icons";
import type { Account } from "../../lib/types";
import type { DragIndicatorState } from "./useAccountReorder";

interface AccountRowCardProps {
  account: Account;
  currency: string;
  dragState: DragIndicatorState;
  onEdit: (account: Account) => void;
  onDragStart: (event: DragEvent, id: string) => void;
  onDragOver: (event: DragEvent, id: string) => void;
  onDragEnd: () => void;
}

export function AccountRowCard({
  account,
  currency,
  dragState,
  onEdit,
  onDragStart,
  onDragOver,
  onDragEnd,
}: AccountRowCardProps) {
  const color = resolveThemeColor(account.color);

  return (
    <div
      draggable
      onDragStart={(event) => onDragStart(event, account.id)}
      onDragOver={(event) => onDragOver(event, account.id)}
      onDragEnd={onDragEnd}
      style={{
        opacity: dragState.isDragged ? 0.5 : 1,
        borderTop: dragState.dropEdge === "top" ? "2px solid var(--accent)" : "none",
        borderBottom: dragState.dropEdge === "bottom" ? "2px solid var(--accent)" : "none",
        position: "relative",
        display: "flex",
        alignItems: "center",
        cursor: "grab",
      }}
    >
      <button
        className="account-card"
        onClick={() => onEdit(account)}
        style={{ flex: 1, borderBottom: "none", paddingRight: 0 }}
      >
        <span
          className="account-icon"
          style={{
            background: `color-mix(in srgb, ${color} 13%, transparent)`,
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
          {formatMoney(account.balance, currency)}
        </span>
      </button>
      <div style={{ padding: "16px 8px 16px 12px", color: "var(--faint)" }}>
        <Icon name="grip-vertical" />
      </div>
    </div>
  );
}
