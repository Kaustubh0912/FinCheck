import { Sheet } from "./Sheet";
import { useAuth } from "../auth/AuthContext";
import { currencySymbol } from "../lib/format";
import { Icon } from "../lib/icons";
import type { Account, AccountType } from "../lib/types";
import { CharCount } from "./CharCount";
import { AccountStylePicker } from "./accounts/AccountStylePicker";
import { useAccountForm } from "./accounts/useAccountForm";

const TYPES: { key: AccountType; label: string; icon: string }[] = [
  { key: "bank", label: "Bank", icon: "bank" },
  { key: "cash", label: "Cash", icon: "cash" },
  { key: "card", label: "Card", icon: "card" },
  { key: "wallet", label: "Wallet", icon: "wallet" },
  { key: "investment", label: "Invest", icon: "invest" },
  { key: "savings", label: "Savings", icon: "piggy" },
  { key: "other", label: "Other", icon: "box" },
];

export function AccountSheet({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: Account }) {
  const { user } = useAuth();
  const symbol = currencySymbol(user?.currency);
  const {
    name,
    setName,
    type,
    changeType,
    icon,
    setIcon,
    color,
    setColor,
    openingBalance,
    changeOpeningBalance,
    goalTarget,
    changeGoalTarget,
    archived,
    setArchived,
    error,
    canSubmit,
    isSaving,
    delayedSavePending,
    isDeleting,
    submit,
    remove,
  } = useAccountForm({ open, onClose, editing });

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? "Edit account" : "New account"}
      footer={
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
          {editing && (
            <div className="sheet-alert-banner danger">
              <Icon name="warning" className="sheet-alert-banner-icon" />
              <div>
                <strong>Warning:</strong> Deleting an account will orphan all its transactions. Unless it was created by mistake, archiving is strongly recommended.
              </div>
            </div>
          )}
          <div className="row gap">
            {editing && (
              <button className="btn btn-ghost-danger" onClick={remove} disabled={isDeleting}>
                <Icon name="trash" /> Delete
              </button>
            )}
            <button className="btn btn-primary grow" onClick={submit} disabled={isSaving || !canSubmit}>
              {delayedSavePending ? "Saving…" : editing ? "Save changes" : "Create account"}
            </button>
          </div>
          {!canSubmit && !isSaving && (
            <p className="field-hint">Give the account a name</p>
          )}
        </div>
      }
    >
      <div className="field">
        <div className="field-header">
          <label className="field-label">Name</label>
          <CharCount current={name.length} max={60} />
        </div>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Bank ****7512"
          maxLength={60}
          autoFocus
        />
      </div>

      <div className="field">
        <label className="field-label">Type</label>
        <div className="chip-grid">
          {TYPES.map((t) => (
            <button
              key={t.key}
              className={`chip ${type === t.key ? "chip-active" : ""}`}
              onClick={() => changeType(t.key)}
            >
              <Icon name={t.icon} /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label className="field-label">Opening balance</label>
        <div className="amount-field small">
          <span className="amount-symbol">{symbol}</span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0"
            value={openingBalance}
            onChange={(e) => changeOpeningBalance(e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label className="field-label">Goal target (Optional)</label>
        <div className="amount-field small">
          <span className="amount-symbol">{symbol}</span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="No goal set"
            value={goalTarget}
            onChange={(e) => changeGoalTarget(e.target.value)}
          />
        </div>
        <p className="date-hint">Set a target balance to track your savings progress.</p>
      </div>

      <AccountStylePicker
        icon={icon}
        onIconChange={setIcon}
        color={color}
        onColorChange={setColor}
      />

      {editing && (
        <label className="toggle-row">
          <span>Archived (hidden from new transactions)</span>
          <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />
        </label>
      )}

      {error && <p className="form-error">{error}</p>}
    </Sheet>
  );
}
