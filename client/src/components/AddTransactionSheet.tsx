import { useId } from "react";
import { Sheet } from "./Sheet";
import { SmartDateInput } from "./SmartDateInput";
import { Icon } from "../lib/icons";
import { useTransactionForm } from "./transaction-form/useTransactionForm";
import { AccountPicker } from "./transaction-form/AccountPicker";
import { SplitOptionsSection } from "./transaction-form/SplitOptionsSection";
import { useAuth } from "../auth/AuthContext";
import { currencySymbol } from "../lib/format";
import { resolveThemeColor } from "../lib/colors";
import type { Transaction, TxnType } from "../lib/types";
import { CharCount } from "./CharCount";

interface Props {
  open: boolean;
  onClose: () => void;
  editing?: Transaction;
}

const TYPES: { key: TxnType | "split"; label: string; icon: string }[] = [
  { key: "expense", label: "Expense", icon: "arrow-up" },
  { key: "income", label: "Income", icon: "arrow-down" },
  { key: "transfer", label: "Transfer", icon: "arrow-right-arrow-left" },
  { key: "split", label: "Split", icon: "scissors" },
];

export function AddTransactionSheet({ open, onClose, editing }: Props) {
  const formId = useId();
  const { user } = useAuth();
  const symbol = currencySymbol(user?.currency);
  const {
    type,
    amount,
    myShare,
    splitMode,
    numPeople,
    fromAccountId,
    toAccountId,
    categoryId,
    date,
    note,
    excludeFromBudget,
    error,
    savedMessage,
    setSplitMode,
    setNumPeople,
    setFromAccountId,
    setToAccountId,
    setCategoryId,
    setDate,
    setNote,
    setExcludeFromBudget,
    changeType,
    changeAmount,
    changeMyShare,
    liveAccounts,
    catsForType,
    isSaving,
    delayedSavePending,
    deleteIsPending,
    canSubmit,
    missingHint,
    submit,
    remove,
  } = useTransactionForm({ open, onClose, editing });
  const accentClass = `accent-${type}`;

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title={editing ? "Edit transaction" : "New transaction"}
        footer={
          <>
            <div className="txn-footer">
              {editing && (
                <button type="button" className="btn btn-ghost-danger" onClick={remove} disabled={deleteIsPending}>
                  <Icon name="trash" /> Delete
                </button>
              )}
              <button type="submit" form={formId} className={`btn btn-primary ${accentClass} grow`} disabled={isSaving}>
                {delayedSavePending ? "Saving…" : editing ? "Save changes" : "Add transaction"}
              </button>
            </div>
            {!canSubmit && !isSaving && (
              <p className="field-hint">{missingHint}</p>
            )}
          </>
        }
      >
        <form id={formId} className="transaction-form" onSubmit={submit}>
          {error && <p className="field-hint txn-error" role="alert">{error}</p>}

          <div className={`txn-type-bar ${accentClass}`}>
            {TYPES.map((t) => (
              <button
                type="button"
                key={t.key}
                className={`txn-type-btn ${type === t.key ? "active" : ""}`}
                onClick={() => changeType(t.key)}
              >
                <Icon name={t.icon} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="txn-amount-block">
            <span className="txn-amount-currency">{symbol}</span>
            <input
              className="txn-amount-input"
              aria-label="Amount"
              type="text"
              inputMode="decimal"
              placeholder="0"
              value={amount}
              size={amount.length || 1}
              autoFocus
              onChange={(e) => changeAmount(e.target.value)}
            />
          </div>

          <div className="txn-fields">
            {type === "split" && (
              <SplitOptionsSection
                splitMode={splitMode}
                onSplitModeChange={setSplitMode}
                numPeople={numPeople}
                onNumPeopleChange={setNumPeople}
                amount={amount}
                myShare={myShare}
                onMyShareChange={changeMyShare}
                symbol={symbol}
              />
            )}

            {liveAccounts.length === 0 ? (
              <p className="txn-empty-hint">Add an account first (Accounts tab) so transactions have somewhere to go.</p>
            ) : (
              <>
                {type === "transfer" ? (
                  <div className="txn-transfer-row">
                    <AccountPicker label="From" accounts={liveAccounts} value={fromAccountId} onChange={setFromAccountId} />
                    <div className="txn-transfer-arrow">
                      <Icon name="arrow-right" />
                    </div>
                    <AccountPicker label="To" accounts={liveAccounts} value={toAccountId} onChange={setToAccountId} />
                  </div>
                ) : type === "income" ? (
                  <AccountPicker label="Deposit to" accounts={liveAccounts} value={toAccountId} onChange={setToAccountId} />
                ) : (
                  <AccountPicker label="Paid from" accounts={liveAccounts} value={fromAccountId} onChange={setFromAccountId} />
                )}

                {type !== "transfer" && catsForType.length > 0 && (
                  <div className="field">
                    <label className="field-label">Category</label>
                    <div className="txn-chip-grid">
                      {catsForType.map((c) => (
                        <button
                          type="button"
                          key={c.id}
                          className={`chip ${categoryId === c.id ? "chip-active" : ""}`}
                          style={categoryId === c.id ? { borderColor: resolveThemeColor(c.color), color: resolveThemeColor(c.color) } : undefined}
                          onClick={() => setCategoryId(categoryId === c.id ? "" : c.id)}
                        >
                          <Icon name={c.icon} /> {c.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <SmartDateInput value={date} onChange={setDate} />

          <div className="field">
            <div className="field-header">
              <label className="field-label" htmlFor="transaction-note">Note</label>
              <CharCount current={note.length} max={200} />
            </div>
            <input
              type="text"
              id="transaction-note"
              className="input"
              placeholder="e.g. Lunch with team"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
            />
          </div>

          {(type === "expense" || type === "saving" || type === "split") && (
            <label className="txn-toggle">
              <div className="txn-toggle-text">
                <span>Exclude from budget</span>
                <span className="txn-toggle-hint">Don&apos;t count this against daily/monthly allowance</span>
              </div>
              <input
                type="checkbox"
                checked={excludeFromBudget}
                onChange={(e) => setExcludeFromBudget(e.target.checked)}
              />
            </label>
          )}
        </form>
      </Sheet>
      {savedMessage && <div className="txn-toast" role="status">{savedMessage}</div>}
    </>
  );
}
