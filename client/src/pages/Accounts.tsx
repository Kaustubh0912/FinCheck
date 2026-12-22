import { useState } from "react";
import { AccountSheet } from "../components/AccountSheet";
import { EmptyState } from "../components/EmptyState";
import { GoalActionSheet } from "../components/GoalActionSheet";
import { AccountRowCard } from "../components/accounts/AccountRowCard";
import { GoalAccountCard } from "../components/accounts/GoalAccountCard";
import { useAccountReorder } from "../components/accounts/useAccountReorder";
import { formatMoney } from "../lib/format";
import { Icon } from "../lib/icons";
import type { Account } from "../lib/types";

export function Accounts() {
  const {
    orderedAccounts,
    hasData,
    isLoading,
    isError,
    refetch,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    getDragState,
  } = useAccountReorder();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Account | undefined>();
  const [view, setView] = useState<"balances" | "goals">("balances");
  const [goalAction, setGoalAction] = useState<{ goal: Account; mode: "add" | "withdraw" } | null>(null);

  const hasGoalTarget = (a: Account) => (a.goalTarget ?? 0) > 0;
  // Keep plain savings accounts (no goal target) visible under Balances so no account is hidden.
  const live = orderedAccounts.filter((a) => !a.archived && (a.type !== "savings" || !hasGoalTarget(a)));
  const goals = orderedAccounts.filter((a) => !a.archived && a.type === "savings" && hasGoalTarget(a));
  const archived = orderedAccounts.filter((a) => a.archived);
  const total = orderedAccounts.filter((a) => !a.archived).reduce((sum, a) => sum + a.balance, 0);

  const openNew = () => {
    setEditing(undefined);
    setSheetOpen(true);
  };

  const openEdit = (account: Account) => {
    setEditing(account);
    setSheetOpen(true);
  };

  return (
    <div className="page accounts">
      <header className="page-head">
        <div>
          <p className="hello">Where your money lives</p>
          <h1>Accounts</h1>
        </div>
        <button type="button" className="btn btn-pill" onClick={openNew}>
          <Icon name="plus" /> Add account
        </button>
      </header>

      {!hasData && isLoading ? (
        <section className="card card-panel" aria-busy="true" aria-label="Loading accounts">
          <div className="skeleton-stack">
            <div className="skeleton-line lg" />
            <div className="skeleton-line md" />
            <div className="skeleton-line md" />
          </div>
        </section>
      ) : !hasData && isError ? (
        <div className="status-banner" role="alert">
          <span className="status-banner-msg">Accounts could not be loaded.</span>
          <button type="button" className="btn btn-pill sm" onClick={() => void refetch()}>Retry</button>
        </div>
      ) : (
        <>
          {isError && hasData && (
            <div className="status-banner" role="alert">
              <span className="status-banner-msg">Showing saved account data; the latest refresh failed.</span>
              <button type="button" className="btn btn-pill sm" onClick={() => void refetch()}>Retry</button>
            </div>
          )}

          <section className="card card-panel networth-card subtle">
            <span className="networth-label">Net across active accounts</span>
            <span className="networth-value">{formatMoney(total)}</span>
          </section>

          <div className="type-toggle" role="group" aria-label="Account view">
            <button
              type="button"
              className={view === "balances" ? "active" : ""}
              aria-pressed={view === "balances"}
              onClick={() => setView("balances")}
            >
              Balances ({live.length})
            </button>
            <button
              type="button"
              className={view === "goals" ? "active" : ""}
              aria-pressed={view === "goals"}
              onClick={() => setView("goals")}
            >
              Savings Goals ({goals.length})
            </button>
          </div>

          {view === "balances" ? (
            live.length > 0 ? (
              <section className="card card-panel">
                <div className="account-list">
                  {live.map((account) => (
                    <AccountRowCard
                      key={account.id}
                      account={account}
                      dragState={getDragState(account.id)}
                      onEdit={openEdit}
                      onDragStart={handleDragStart}
                      onDragOver={handleDragOver}
                      onDragEnd={handleDragEnd}
                    />
                  ))}
                </div>
              </section>
            ) : (
              <EmptyState
                icon="wallet"
                title="No accounts yet"
                description="Add a bank account, cash wallet, card, or savings account to get started."
                actionLabel="Add account"
                onAction={openNew}
              />
            )
          ) : goals.length > 0 ? (
            <section className="card card-panel">
              <div className="account-list">
                {goals.map((account) => (
                  <GoalAccountCard
                    key={account.id}
                    account={account}
                    dragState={getDragState(account.id)}
                    onEdit={openEdit}
                    onGoalAction={(goal, mode) => setGoalAction({ goal, mode })}
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOver}
                    onDragEnd={handleDragEnd}
                  />
                ))}
              </div>
            </section>
          ) : (
            <EmptyState
              icon="piggy"
              title="No savings goals yet"
              description="Create or edit a savings account with a target amount to track progress here."
              actionLabel="Add account"
              onAction={openNew}
            />
          )}

          {archived.length > 0 && view === "balances" && (
            <section className="card card-panel">
              <div className="section-label">
                <Icon name="archive" /> Archived ({archived.length})
              </div>
              <div className="account-list dim">
                {archived.map((account) => (
                  <AccountRowCard
                    key={account.id}
                    account={account}
                    dragState={getDragState(account.id)}
                    onEdit={openEdit}
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOver}
                    onDragEnd={handleDragEnd}
                  />
                ))}
              </div>
            </section>
          )}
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
