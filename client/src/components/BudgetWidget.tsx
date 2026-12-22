import { formatMoney, monthLabel } from "../lib/format";

interface BudgetWidgetProps {
  expense: number; // minor units
  todayExpense: number; // minor units
  monthlyBudget: number | null | undefined; // minor units
  selectedMonth?: Date;
}

export function BudgetWidget({ expense, todayExpense, monthlyBudget, selectedMonth }: BudgetWidgetProps) {
  if (!monthlyBudget) {
    return null;
  }

  const now = new Date();
  const target = selectedMonth ?? now;
  const targetKey = target.getFullYear() * 12 + target.getMonth();
  const currentKey = now.getFullYear() * 12 + now.getMonth();
  const isCurrentMonth = targetKey === currentKey;
  const isPastMonth = targetKey < currentKey;

  if (!isCurrentMonth) {
    const remaining = monthlyBudget - expense;
    const isOver = remaining < 0;
    const pct = Math.min(100, Math.max(0, Math.round((expense / monthlyBudget) * 100)));

    return (
      <section
        className="card card-panel budget-widget"
        data-status={isOver ? "danger" : "safe"}
        data-period={isPastMonth ? "past" : "future"}
      >
        <h2 className="card-title">{isPastMonth ? "Month summary" : "Planned month"}</h2>

        <div className="budget-hero">
          <div className="budget-allowance serif">
            {formatMoney(expense)}
            <span className="budget-per-day muted"> of {formatMoney(monthlyBudget)}</span>
          </div>
          <span className="date-hint">{monthLabel(target)}</span>
        </div>

        <meter
          className="budget-meter"
          min={0}
          max={Math.max(1, monthlyBudget)}
          value={Math.min(expense, Math.max(1, monthlyBudget))}
          low={monthlyBudget * 0.75}
          high={monthlyBudget}
          optimum={0}
          aria-label="Monthly spending against budget"
          aria-valuetext={`${formatMoney(expense)} spent of ${formatMoney(monthlyBudget)} monthly budget${isOver ? `, ${formatMoney(Math.abs(remaining))} over budget` : `, ${formatMoney(remaining)} under budget`}`}
        >
          {pct}%
        </meter>

        <div className="budget-meta budget-meta-split">
          <span>{pct}% of budget used</span>
          {isOver ? (
            <span className="amt-expense">{formatMoney(Math.abs(remaining))} over budget</span>
          ) : (
            <span className="amt-income">{formatMoney(remaining)} remaining</span>
          )}
        </div>

        <div className="budget-meta budget-pace">
          <span className="budget-history-note">
            {isPastMonth
              ? "Historical total for this closed month. Switch to the current month for today's allowance."
              : "Upcoming month. Daily allowance activates once this month begins."}
          </span>
        </div>
      </section>
    );
  }

  const year = now.getFullYear();
  const month = now.getMonth();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const currentDay = now.getDate();

  const daysLeft = totalDays - currentDay + 1;
  const daysElapsed = currentDay;

  const monthExpenseBeforeToday = Math.max(0, expense - todayExpense);
  const todaysBudget = Math.max(0, (monthlyBudget - monthExpenseBeforeToday) / daysLeft);
  const leftToday = todaysBudget - todayExpense;

  const pctSpentToday = todaysBudget > 0 ? Math.min(100, Math.max(0, (todayExpense / todaysBudget) * 100)) : 100;
  const isDangerToday = leftToday < 0;

  const expectedSpend = (monthlyBudget / totalDays) * daysElapsed;
  const isOverPace = expense > expectedSpend;
  const paceDiff = Math.abs(expense - expectedSpend);

  return (
    <section
      className="card card-panel budget-widget"
      data-status={isDangerToday ? "danger" : "safe"}
      data-pace={isOverPace ? "over" : "under"}
    >
      <h2 className="card-title">Allowance</h2>

      <div className="budget-hero">
        <div className="budget-allowance serif">
          {formatMoney(todaysBudget)}
          <span className="budget-per-day muted"> / day</span>
        </div>
        <span className="date-hint">{daysLeft} days left in {now.toLocaleString("en-IN", { month: "long" })}</span>
      </div>

      <meter
        className="budget-meter"
        min={0}
        max={Math.max(1, todaysBudget)}
        value={Math.min(todayExpense, Math.max(1, todaysBudget))}
        low={todaysBudget * 0.75}
        high={todaysBudget}
        optimum={0}
        aria-label="Daily spending allowance"
        aria-valuetext={`${formatMoney(todayExpense)} spent of ${formatMoney(todaysBudget)} daily allowance${isDangerToday ? `, ${formatMoney(Math.abs(leftToday))} over budget` : `, ${formatMoney(leftToday)} left`}`}
      >
        {pctSpentToday}%
      </meter>

      <div className="budget-meta budget-meta-split">
        <span>
          <span className="budget-spent-val">{formatMoney(todayExpense)}</span> spent today
        </span>
        {isDangerToday ? (
          <span className="amt-expense">
            {formatMoney(Math.abs(leftToday))} over budget
          </span>
        ) : (
          <span className="amt-income">
            {formatMoney(leftToday)} left
          </span>
        )}
      </div>

      <div className="budget-meta budget-pace">
        {isOverPace ? (
          <span className="amt-expense">
            At this rate you&apos;ll overspend by {formatMoney((expense / daysElapsed) * totalDays - monthlyBudget)} this month
          </span>
        ) : (
          <span className="muted">
            You&apos;re {formatMoney(paceDiff)} under pace
          </span>
        )}
      </div>
    </section>
  );
}
