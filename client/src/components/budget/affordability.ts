import { formatMoney } from "../../lib/format";

export interface ConsequenceRow {
  label: string;
  value: string;
  detail?: string;
  status: "green" | "amber" | "red";
  pill: string;
}

export interface AffordabilityResult {
  verdict: string;
  verdictIcon: string;
  verdictClass: "green" | "amber" | "red";
  rows: ConsequenceRow[];
}

export function evaluateAffordability(params: {
  amountMajor: number;
  monthlyBudget: number;
  expense: number;
  todayExpense: number;
  netWorth: number;
  currency: string;
  now?: Date;
}): AffordabilityResult {
  const {
    amountMajor,
    monthlyBudget,
    expense,
    todayExpense,
    netWorth,
    currency,
    now = new Date(),
  } = params;

  const enteredAmountInMinorUnits = Math.round(amountMajor * 100);
  const year = now.getFullYear();
  const month = now.getMonth();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const currentDay = now.getDate();
  const daysLeft = totalDays - currentDay + 1;

  const monthExpenseBeforeToday = Math.max(0, expense - todayExpense);
  const todaysBudget = Math.max(0, (monthlyBudget - monthExpenseBeforeToday) / daysLeft);
  const leftToday = todaysBudget - todayExpense;

  const newLeftToday = leftToday - enteredAmountInMinorUnits;
  const newMonthLeft = monthlyBudget - expense - enteredAmountInMinorUnits;
  const pctMonthlyBudget = (enteredAmountInMinorUnits / monthlyBudget) * 100;

  let verdict: string;
  let verdictIcon: string;
  let verdictClass: "green" | "amber" | "red";

  if (newLeftToday >= 0 && newMonthLeft >= 0 && pctMonthlyBudget < 15) {
    verdict = "Yes, you can afford this";
    verdictIcon = "circle-check";
    verdictClass = "green";
  } else if (newMonthLeft >= 0 && (newLeftToday < 0 || pctMonthlyBudget >= 15)) {
    verdict = "Afford it, but it'll cost you";
    verdictIcon = "warning";
    verdictClass = "amber";
  } else {
    verdict = "This would put you over budget";
    verdictIcon = "circle-xmark";
    verdictClass = "red";
  }

  const r1Status = newLeftToday >= 0 ? "green" : "red";
  const row1: ConsequenceRow = {
    label: "Today's headroom",
    value:
      newLeftToday >= 0
        ? `${formatMoney(newLeftToday, currency)} left for today`
        : `${formatMoney(Math.abs(newLeftToday), currency)} over today's limit`,
    status: r1Status,
    pill: r1Status === "green" ? "GOOD" : "OVER",
  };

  const pctMonthRemaining = newMonthLeft > 0 ? (newMonthLeft / monthlyBudget) * 100 : 0;
  const r2Status = newMonthLeft < 0 ? "red" : pctMonthRemaining > 10 ? "green" : "amber";
  const row2: ConsequenceRow = {
    label: "Monthly budget",
    value:
      newMonthLeft >= 0
        ? `${formatMoney(newMonthLeft, currency)} left for the month`
        : `${formatMoney(Math.abs(newMonthLeft), currency)} over monthly budget`,
    detail: `${pctMonthlyBudget.toFixed(1)}% of monthly budget`,
    status: r2Status,
    pill: r2Status === "green" ? "GOOD" : r2Status === "amber" ? "LOW" : "OVER",
  };

  const newDailyBudget = daysLeft - 1 > 0 ? Math.max(0, newMonthLeft / (daysLeft - 1)) : 0;
  const diffDaily = todaysBudget - newDailyBudget;
  const isIncrease = diffDaily < 0;
  const absDiffDaily = Math.abs(diffDaily);
  const diffDailyMajor = diffDaily / 100;
  const r3Status = diffDailyMajor > 500 ? "red" : diffDailyMajor >= 200 ? "amber" : "green";
  const row3: ConsequenceRow = {
    label: "Ripple on remaining days",
    value:
      diffDaily === 0
        ? `Daily allowance stays at ${formatMoney(todaysBudget, currency)}`
        : `Daily allowance ${isIncrease ? "increases" : "drops"} from ${formatMoney(todaysBudget, currency)} to ${formatMoney(newDailyBudget, currency)}`,
    detail:
      diffDaily === 0
        ? "No change"
        : `${formatMoney(absDiffDaily, currency)} ${isIncrease ? "more" : "less"} per day`,
    status: r3Status,
    pill: r3Status === "green" ? "OKAY" : r3Status === "amber" ? "WARN" : "OUCH",
  };

  const newNetWorth = netWorth - enteredAmountInMinorUnits;
  const pctNetWorth = netWorth > 0 ? (enteredAmountInMinorUnits / netWorth) * 100 : 0;
  const r4Status = pctNetWorth > 5 ? "red" : pctNetWorth >= 1 ? "amber" : "green";
  const row4: ConsequenceRow = {
    label: "Net worth impact",
    value: `Balance ${formatMoney(netWorth, currency)} → ${formatMoney(newNetWorth, currency)}`,
    detail: `${pctNetWorth.toFixed(1)}% of total balance`,
    status: r4Status,
    pill: r4Status === "green" ? "SAFE" : r4Status === "amber" ? "NOTICE" : "HIGH",
  };

  return {
    verdict,
    verdictIcon,
    verdictClass,
    rows: [row1, row2, row3, row4],
  };
}
