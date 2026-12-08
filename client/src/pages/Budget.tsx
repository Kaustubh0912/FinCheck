import { useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useSummary } from "../api/hooks";
import { monthLabel, monthRange } from "../lib/format";
import { Icon } from "../lib/icons";
import { BudgetWidget } from "../components/BudgetWidget";
import { AffordabilityCard } from "../components/budget/AffordabilityCard";

export function Budget() {
  const { user } = useAuth();
  const currency = user?.currency ?? "INR";
  const [monthDate, setMonthDate] = useState(new Date());
  const range = useMemo(() => monthRange(monthDate), [monthDate]);

  const shiftMonth = (delta: number) =>
    setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1));

  const { data: summary } = useSummary(range);

  const expense = summary?.expense ?? 0;
  const todayExpense = summary?.todayExpense ?? 0;
  const monthlyBudget = user?.monthlyBudget ?? 0;
  const netWorth = summary?.netWorth ?? 0;

  return (
    <div className="page budget">
      <header className="page-head" style={{ marginBottom: 16 }}>
        <div>
          <h1>Budget</h1>
        </div>
      </header>

      <div className="month-switch-wrap" style={{ marginBottom: 24 }}>
        <div className="month-switch">
          <button className="icon-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            <Icon name="chevron-left" />
          </button>
          <span>{monthLabel(monthDate)}</span>
          <button className="icon-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
            <Icon name="chevron-right" />
          </button>
        </div>
      </div>

      <BudgetWidget
        expense={expense}
        todayExpense={todayExpense}
        monthlyBudget={monthlyBudget > 0 ? monthlyBudget : undefined}
      />

      <AffordabilityCard
        currency={currency}
        monthlyBudget={monthlyBudget}
        expense={expense}
        todayExpense={todayExpense}
        netWorth={netWorth}
      />
    </div>
  );
}
