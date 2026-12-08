import { resolveThemeColor } from "../../lib/colors";
import { Icon } from "../../lib/icons";
import type { Account } from "../../lib/types";

interface AccountPickerProps {
  label: string;
  accounts: Pick<Account, "id" | "name" | "icon" | "color">[];
  value: string;
  onChange: (id: string) => void;
}

export function AccountPicker({ label, accounts, value, onChange }: AccountPickerProps) {
  return (
    <div className="field">
      <label className="field-label">{label}</label>
      <div className="txn-chip-scroll">
        {accounts.map((account) => (
          <button
            type="button"
            key={account.id}
            className={`chip ${value === account.id ? "chip-active" : ""}`}
            style={
              value === account.id
                ? { borderColor: resolveThemeColor(account.color), color: resolveThemeColor(account.color) }
                : undefined
            }
            onClick={() => onChange(account.id)}
          >
            <Icon name={account.icon} /> {account.name}
          </button>
        ))}
      </div>
    </div>
  );
}
