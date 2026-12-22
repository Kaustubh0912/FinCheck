import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useSummary, useTransactions } from "../api/hooks";
import { formatMoney, monthLabel, monthRange } from "../lib/format";
import { resolveThemeColor } from "../lib/colors";
import { Icon } from "../lib/icons";
import { TransactionItem } from "../components/TransactionItem";
import { AddTransactionSheet } from "../components/AddTransactionSheet";
import { EmptyState } from "../components/EmptyState";
import { Sheet } from "../components/Sheet";
import type { Transaction } from "../lib/types";

export function Dashboard() {
  const { user } = useAuth();
  const [monthDate, setMonthDate] = useState(new Date());
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const range = useMemo(() => monthRange(monthDate), [monthDate]);

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
    refetch: refetchSummary,
  } = useSummary(range);
  const {
    data: recent = [],
    isLoading: recentLoading,
    isError: recentError,
    refetch: refetchRecent,
  } = useTransactions({ limit: 6 });
  const [editing, setEditing] = useState<Transaction | null>(null);

  const {
    data: categoryTransactions = [],
    isLoading: catLoading,
    isError: catError,
    refetch: refetchCategory,
  } = useTransactions(
    {
      categoryId: selectedCategoryId ?? undefined,
      from: range.from,
      to: range.to,
    },
    !!selectedCategoryId
  );

  const shiftMonth = (delta: number) =>
    setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1));

  const activeAccounts = (summary?.accounts ?? []).filter((a) => !a.archived);
  const allCats = summary?.byCategory ?? [];
  const cats = allCats.slice(0, 6);
  const totalCategorySpend = allCats.reduce((sum, c) => sum + c.amount, 0);
  const maxAmt = Math.max(1, ...cats.map((c) => c.amount));
  const selectedCat = allCats.find((c) => c.categoryId === selectedCategoryId);
  const summaryUnavailable = summaryError && !summary;
  const recentUnavailable = recentError && recent.length === 0;

  const monthlyBudget = user?.monthlyBudget ?? 0;
  const monthExpense = summary?.expense ?? 0;
  const budgetPct = monthlyBudget > 0 ? Math.min(100, Math.round((monthExpense / monthlyBudget) * 100)) : 0;
  const budgetRemaining = monthlyBudget - monthExpense;
  const isOverBudget = monthlyBudget > 0 && budgetRemaining < 0;

  return (
    <div className="page dashboard">
      <header className="page-head">
        <div>
          <p className="hello">Hello, {user?.name?.split(" ")[0] ?? "there"}</p>
          <h1>Overview</h1>
        </div>
        <div className="month-switch-wrap">
          <div className="month-switch">
            <button type="button" className="icon-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              <Icon name="chevron-left" />
            </button>
            <span>{monthLabel(monthDate)}</span>
            <button type="button" className="icon-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
              <Icon name="chevron-right" />
            </button>
          </div>
        </div>
      </header>

      {(summaryError && !summaryUnavailable || recentError && !recentUnavailable) && (
        <div className="status-banner" role="alert">
          <span className="status-banner-msg">
            <Icon name="warning" />
            <span>Some financial data could not be loaded right now.</span>
          </span>
          <button
            type="button"
            className="btn btn-pill sm"
            onClick={() => {
              if (summaryError) void refetchSummary();
              if (recentError) void refetchRecent();
            }}
          >
            Retry
          </button>
        </div>
      )}

      <section className="ledger-masthead" aria-label="Balance and monthly budget">
        <div className="ledger-masthead-main">
          <span className="networth-label">Total balance</span>
          {summaryUnavailable ? (
            <div className="status-banner" role="alert">
              <span>Balance data is unavailable.</span>
              <button type="button" className="btn btn-pill sm" onClick={() => void refetchSummary()}>Retry</button>
            </div>
          ) : summaryLoading && !summary ? (
            <div className="skeleton-stack" aria-busy="true" aria-label="Loading balance">
              <div className="skeleton-line lg" />
              <div className="skeleton-line sm" />
            </div>
          ) : (
            <>
              <span className="networth-value">{formatMoney(summary?.netWorth ?? 0)}</span>
              {activeAccounts.length > 0 ? (
                <div className="networth-accounts">
                  {activeAccounts.map((a) => (
                    <Link key={a.id} to="/accounts" className="networth-chip">
                      <Icon name={a.icon} />
                      <span className="networth-chip-name">{a.name}</span>
                      <span className="networth-chip-sep" aria-hidden="true">·</span>
                      <span className="networth-chip-bal">{formatMoney(a.balance)}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="card-subtitle">
                  No active accounts yet.{" "}
                  <Link to="/accounts" className="link">Add an account</Link>
                </p>
              )}
            </>
          )}
        </div>

        <div className="ledger-masthead-side">
          {monthlyBudget > 0 ? summaryUnavailable ? (
            <div className="budget-pace-mini">
              <span className="eyebrow">Monthly budget</span>
              <p className="budget-pace-mini-meta">Spending pace is unavailable.</p>
              <button type="button" className="link" onClick={() => void refetchSummary()}>Retry</button>
            </div>
          ) : (
            summaryLoading && !summary ? (
              <div className="budget-pace-mini" aria-busy="true" aria-label="Loading monthly budget">
                <span className="eyebrow">Monthly budget</span>
                <div className="skeleton-line sm" />
                <div className="skeleton-line" />
              </div>
            ) : (
              <div className="budget-pace-mini">
                <div className="budget-pace-mini-head">
                  <span className="eyebrow">Monthly budget</span>
                  <Link to="/budget" className="link">Open Budget</Link>
                </div>
                <div className="budget-pace-mini-head">
                  <span className="budget-pace-mini-value">
                    {formatMoney(monthExpense)}
                  </span>
                  <span className={`budget-pace-mini-meta ${isOverBudget ? "amt-expense" : ""}`}>
                    {budgetPct}% of {formatMoney(monthlyBudget)}
                  </span>
                </div>
                <div className="budget-pace-track" aria-hidden="true">
                  <div
                    className={`budget-pace-fill${isOverBudget ? " over" : ""}`}
                    style={{ width: `${budgetPct}%` }}
                  />
                </div>
                <span className={`budget-pace-mini-meta ${isOverBudget ? "amt-expense" : "amt-income"}`}>
                  {isOverBudget
                    ? `${formatMoney(Math.abs(budgetRemaining))} over budget`
                    : `${formatMoney(budgetRemaining)} remaining in ${monthLabel(monthDate)}`}
                </span>
              </div>
            )
          ) : (
            <div className="budget-pace-mini">
              <span className="eyebrow">Monthly budget</span>
              <p className="budget-pace-mini-meta">
                Set a spending limit to unlock daily allowance and pace tracking.
              </p>
              <div>
                <Link to="/settings" className="link">Set monthly budget</Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="ledger-grid">
        <div className="ledger-col">
          <div className="stat-row">
            <div className="stat-card">
              <span className="stat-label">Income</span>
              <span className="stat-value amt-income">
                {summaryUnavailable ? "Unavailable" : summaryLoading && !summary ? "—" : formatMoney(summary?.income ?? 0)}
              </span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Spent</span>
              <span className="stat-value amt-expense">
                {summaryUnavailable ? "Unavailable" : summaryLoading && !summary ? "—" : formatMoney(summary?.expense ?? 0)}
              </span>
            </div>
          </div>

          <section className="card card-panel">
            <div className="card-head">
              <h2 className="card-title">Where it went</h2>
              {totalCategorySpend > 0 && (
                <span className="card-subtitle">{formatMoney(totalCategorySpend)} total</span>
              )}
            </div>

            {summaryUnavailable ? (
              <div className="status-banner" role="alert">
                <span>Spending categories are unavailable.</span>
                <button type="button" className="btn btn-pill sm" onClick={() => void refetchSummary()}>Retry</button>
              </div>
            ) : summaryLoading && !summary ? (
              <div className="skeleton-stack" aria-busy="true" aria-label="Loading spending breakdown">
                <div className="skeleton-line md" />
                <div className="skeleton-line md" />
                <div className="skeleton-line md" />
              </div>
            ) : cats.length === 0 ? (
              <EmptyState
                icon="tag"
                title="No spending recorded"
                description={`Expenses logged in ${monthLabel(monthDate)} will appear here by category.`}
                actionLabel="Add transaction"
                onAction={() => setAddOpen(true)}
              />
            ) : (
              <div className="breakdown">
                {cats.map((c) => {
                  const share = totalCategorySpend > 0 ? Math.round((c.amount / totalCategorySpend) * 100) : 0;
                  return (
                    <button
                      type="button"
                      className={`bd-row${selectedCategoryId === c.categoryId ? " active" : ""}`}
                      key={c.categoryId ?? c.name}
                      onClick={() => setSelectedCategoryId(c.categoryId ?? null)}
                      aria-pressed={selectedCategoryId === c.categoryId}
                    >
                      <div className="bd-head">
                        <span className="bd-name">
                          <Icon name={c.icon} style={{ color: resolveThemeColor(c.color) }} />
                          <span>{c.name}</span>
                        </span>
                        <span className="bd-amt-group">
                          <span className="bd-share">{share}%</span>
                          <span className="bd-amt">{formatMoney(c.amount)}</span>
                        </span>
                      </div>
                      <div className="bd-track">
                        <div
                          className="bd-fill"
                          style={{
                            width: `${(c.amount / maxAmt) * 100}%`,
                            backgroundColor: resolveThemeColor(c.color),
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
                {allCats.length > cats.length && (
                  <p className="bd-footnote">
                    Showing top {cats.length} of {allCats.length} categories for {monthLabel(monthDate)}.
                  </p>
                )}
              </div>
            )}
          </section>
        </div>

        <div className="ledger-col">
          <section className="card card-panel">
            <div className="card-head">
              <h2 className="card-title">Recent activity</h2>
              <Link to="/transactions" className="link">
                See all
              </Link>
            </div>
            {recentUnavailable ? (
              <div className="status-banner" role="alert">
                <span>Recent activity is unavailable.</span>
                <button type="button" className="btn btn-pill sm" onClick={() => void refetchRecent()}>Retry</button>
              </div>
            ) : recentLoading ? (
              <div className="skeleton-stack" aria-busy="true" aria-label="Loading recent transactions">
                <div className="skeleton-line md" />
                <div className="skeleton-line md" />
                <div className="skeleton-line md" />
              </div>
            ) : recent.length === 0 ? (
              <EmptyState
                icon="activity"
                title="No transactions yet"
                description="Log your first income, expense, or transfer to start tracking balances."
                actionLabel="Add transaction"
                onAction={() => setAddOpen(true)}
              />
            ) : (
              <div className="txn-list">
                {recent.map((t) => (
                  <TransactionItem key={t.id} txn={t} onClick={() => setEditing(t)} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <Sheet
        open={!!selectedCategoryId}
        onClose={() => setSelectedCategoryId(null)}
        title={
          selectedCat ? (
            <span className="sheet-title-cat">
              <Icon name={selectedCat.icon} style={{ color: resolveThemeColor(selectedCat.color) }} />
              <span>{selectedCat.name}</span>
            </span>
          ) : (
            "Transactions"
          )
        }
      >
        {catError && categoryTransactions.length === 0 ? (
          <div className="status-banner" role="alert">
            <span>Category transactions are unavailable.</span>
            <button type="button" className="btn btn-pill sm" onClick={() => void refetchCategory()}>Retry</button>
          </div>
        ) : catLoading ? (
          <div className="skeleton-stack" aria-busy="true" aria-label="Loading category transactions">
            <div className="skeleton-line md" />
            <div className="skeleton-line md" />
          </div>
        ) : categoryTransactions.length === 0 ? (
          <EmptyState
            icon="tag"
            title="No matching entries"
            description="No transactions for this category in the selected month."
          />
        ) : (
          <div className="txn-list fade-in">
            {categoryTransactions.map((t) => (
              <TransactionItem key={t.id} txn={t} onClick={() => setEditing(t)} />
            ))}
          </div>
        )}
      </Sheet>

      <AddTransactionSheet open={addOpen} onClose={() => setAddOpen(false)} />
      <AddTransactionSheet open={!!editing} editing={editing ?? undefined} onClose={() => setEditing(null)} />
    </div>
  );
}
