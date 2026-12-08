import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { AccountSheet } from "../components/AccountSheet";
import { GoalActionSheet } from "../components/GoalActionSheet";
import { AccountRowCard } from "../components/accounts/AccountRowCard";
import { GoalAccountCard } from "../components/accounts/GoalAccountCard";
import { useAccountReorder } from "../components/accounts/useAccountReorder";
import { formatMoney } from "../lib/format";
import { Icon } from "../lib/icons";
import type { Account } from "../lib/types";

export function Accounts() {
  const { user } = useAuth();
  const currency = user?.currency ?? "INR";
  const {
    orderedAccounts,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    getDragState,
  } = useAccountReorder();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Account | undefined>();
  const [view, setView] = useState<"balances" | "goals">("balances");
  const [goalAction, setGoalAction] = useState<{ goal: Account; mode: "add" | "withdraw" } | null>(null);

  const live = orderedAccounts.filter((a) => !a.archived && a.type !== "savings");
  const savings = orderedAccounts.filter((a) => !a.archived && a.type === "savings");
  const archived = orderedAccounts.filter((a) => a.archived);
  const total = orderedAccounts.filter((a) => !a.archived).reduce((sum, a) => sum + a.balance, 0);
  const goals = savings.filter((a) => (a.goalTarget ?? 0) > 0);

  const openNew = () => {
    setEditing(undefined);
    setSheetOpen(true);
  };

  const openEdit = (account: Account) => {
    setEditing(account);
    setSheetOpen(true);
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>Accounts</h1>
        <button className="btn btn-pill" onClick={openNew}>
          <Icon name="plus" /> Add
        </button>
      </header>

      <section className="networth-card subtle">
        <span className="networth-label">Net across accounts</span>
        <span className="networth-value">{formatMoney(total, currency)}</span>
      </section>

      <div className="type-toggle" style={{ marginTop: 8 }}>
        <button className={view === "balances" ? "active" : ""} onClick={() => setView("balances")}>
          Balances
        </button>
        <button className={view === "goals" ? "active" : ""} onClick={() => setView("goals")}>
          Savings Goals
        </button>
      </div>

      {view === "balances" ? (
        <>
          <div className="account-list">
            {live.map((account) => (
              <AccountRowCard
                key={account.id}
                account={account}
                currency={currency}
                dragState={getDragState(account.id)}
                onEdit={openEdit}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
              />
            ))}
          </div>
          {live.length === 0 && (
            <p className="muted center pad">No accounts yet. Add a bank, cash or card to get started.</p>
          )}
        </>
      ) : (
        <>
          <div className="account-list">
            {goals.map((account) => (
              <GoalAccountCard
                key={account.id}
                account={account}
                currency={currency}
                dragState={getDragState(account.id)}
                onEdit={openEdit}
                onGoalAction={(goal, mode) => setGoalAction({ goal, mode })}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
              />
            ))}
          </div>
          {goals.length === 0 && (
            <div className="empty-state-card">
              <div className="empty-state-icon">
                <Icon name="piggy" />
              </div>
              <h3 className="empty-state-title serif">No savings goals yet</h3>
              <p className="muted" style={{ fontSize: "0.85rem", maxWidth: 300, margin: "6px auto 0" }}>
                Edit an account to set a target balance and track your progress here.
              </p>
            </div>
          )}
        </>
      )}

      {archived.length > 0 && view === "balances" && (
        <>
          <div className="section-label">
            <Icon name="archive" /> Archived
          </div>
          <div className="account-list dim">
            {archived.map((account) => (
              <AccountRowCard
                key={account.id}
                account={account}
                currency={currency}
                dragState={getDragState(account.id)}
                onEdit={openEdit}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
              />
            ))}
          </div>
        </>
      )}

      <AccountSheet open={sheetOpen} editing={editing} onClose={() => setSheetOpen(false)} />

      {goalAction && (
        <GoalActionSheet
          open={!!goalAction}
          goal={goalAction.goal}
          mode={goalAction.mode}
          onClose={() => setGoalAction(null)}
        />
      )}
    </div>
  );
}
