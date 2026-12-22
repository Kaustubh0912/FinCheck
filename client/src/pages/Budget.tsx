import { useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useSummary } from "../api/hooks";
import { monthLabel, monthRange } from "../lib/format";
import { Icon } from "../lib/icons";
import { BudgetWidget } from "../components/BudgetWidget";
import { AffordabilityCard } from "../components/budget/AffordabilityCard";
import { EmptyState } from "../components/EmptyState";

export function Budget() {
  const { user } = useAuth();
  const [monthDate, setMonthDate] = useState(new Date());
  const range = useMemo(() => monthRange(monthDate), [monthDate]);

  const shiftMonth = (delta: number) =>
    setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1));

  const { data: summary, isLoading, isError, refetch } = useSummary(range);
  const summaryUnavailable = isError && !summary;

  const now = new Date();
  const isCurrentMonth =
    monthDate.getFullYear() === now.getFullYear() &&
    monthDate.getMonth() === now.getMonth();

  const expense = summary?.expense ?? 0;
  const todayExpense = summary?.todayExpense ?? 0;
  const monthlyBudget = user?.monthlyBudget ?? 0;
  const netWorth = summary?.netWorth ?? 0;

  return (
    <div className="page budget">
      <header className="page-head">
        <div>
          <p className="hello">Monthly pacing</p>
          <h1>Budget</h1>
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

      {isError && summary && (
        <div className="status-banner" role="alert">
          <span className="status-banner-msg">
            <Icon name="warning" />
            <span>Could not load spending data for {monthLabel(monthDate)}.</span>
          </span>
          <button type="button" className="btn btn-pill sm" onClick={() => void refetch()}>
            Retry
          </button>
        </div>
      )}

      {summaryUnavailable ? (
        <section className="status-banner" role="alert">
          <span className="status-banner-msg">
            <Icon name="warning" />
            <span>Budget data could not be loaded for {monthLabel(monthDate)}.</span>
          </span>
          <button type="button" className="btn btn-pill sm" onClick={() => void refetch()}>
            Retry
          </button>
        </section>
      ) : isLoading && !summary ? (
        <section className="card card-panel" aria-busy="true" aria-label="Loading budget">
          <div className="skeleton-stack">
            <div className="skeleton-line lg" />
            <div className="skeleton-line sm" />
            <div className="skeleton-line md" />
          </div>
        </section>
      ) : monthlyBudget <= 0 ? (
        <EmptyState
          icon="invest"
          title="No monthly budget set"
          description="Set a monthly spending limit in Settings to unlock your daily allowance, spending pace, and affordability checks."
          actionLabel="Set budget in Settings"
          actionTo="/settings"
        />
      ) : (
        <div className="budget-grid">
          <BudgetWidget
            expense={expense}
            todayExpense={todayExpense}
            monthlyBudget={monthlyBudget}
            selectedMonth={monthDate}
          />

          <AffordabilityCard
            monthlyBudget={monthlyBudget}
            expense={expense}
            todayExpense={todayExpense}
            netWorth={netWorth}
            isCurrentMonth={isCurrentMonth}
            selectedMonthLabel={monthLabel(monthDate)}
          />
        </div>
      )}
    </div>
  );
}
