import { useRef, useState } from "react";
import { currencySymbol } from "../../lib/format";
import { Icon } from "../../lib/icons";
import { evaluateAffordability } from "./affordability";

interface AffordabilityCardProps {
  monthlyBudget: number;
  expense: number;
  todayExpense: number;
  netWorth: number;
  isCurrentMonth?: boolean;
  selectedMonthLabel?: string;
}

export function AffordabilityCard({
  monthlyBudget,
  expense,
  todayExpense,
  netWorth,
  isCurrentMonth = true,
  selectedMonthLabel,
}: AffordabilityCardProps) {
  const [checkAmount, setCheckAmount] = useState("");
  const [showConsequence, setShowConsequence] = useState(false);
  const lastCompositionEndAt = useRef<number | null>(null);

  const handleCheck = () => {
    const amt = parseFloat(checkAmount);
    if (isNaN(amt) || amt <= 0) {
      setShowConsequence(false);
      return;
    }
    setShowConsequence(true);
  };

  const parsedAmount = parseFloat(checkAmount);
  const result =
    isCurrentMonth && showConsequence && monthlyBudget > 0 && !isNaN(parsedAmount) && parsedAmount > 0
      ? evaluateAffordability({
          amountMajor: parsedAmount,
          monthlyBudget,
          expense,
          todayExpense,
          netWorth,
        })
      : null;

  return (
    <section className="card card-panel">
      <h2 className="card-title">Can I afford this?</h2>
      {!isCurrentMonth ? (
        <p className="muted card-desc">
          Affordability checks use today&apos;s remaining allowance. Switch back from{" "}
          {selectedMonthLabel ?? "this month"} to the current month to simulate a purchase.
        </p>
      ) : (
        <>
          <div className="field">
            <label htmlFor="afford-amount" className="field-label">
              Purchase amount
            </label>
            <div className="amount-field small">
              <span className="amount-symbol">{currencySymbol()}</span>
              <input
                id="afford-amount"
                className="amount-inline-input"
                type="number"
                inputMode="decimal"
                placeholder="0"
                value={checkAmount}
                onChange={(e) => {
                  setCheckAmount(e.target.value);
                  setShowConsequence(false);
                }}
                onCompositionEnd={(e) => {
                  lastCompositionEndAt.current = e.nativeEvent.timeStamp;
                }}
                onKeyDown={(e) => {
                  if (
                    e.key !== "Enter" ||
                    e.nativeEvent.isComposing ||
                    (lastCompositionEndAt.current !== null &&
                      Math.abs(e.nativeEvent.timeStamp - lastCompositionEndAt.current) < 50)
                  ) {
                    return;
                  }
                  e.preventDefault();
                  handleCheck();
                }}
              />
              <button type="button" className="btn btn-pill sm amount-check-btn" onClick={handleCheck}>
                Check
              </button>
            </div>
          </div>

          {result && (
            <div className="consequence-panel">
              <div className={`verdict-banner ${result.verdictClass}`}>
                <Icon name={result.verdictIcon} />
                <span>{result.verdict}</span>
              </div>

              {result.rows.map((row) => (
                <div key={row.label} className="consequence-row">
                  <div className="consequence-info">
                    <span className="consequence-label">{row.label}</span>
                    <span className="consequence-value">{row.value}</span>
                    {row.detail && <span className="consequence-detail">{row.detail}</span>}
                  </div>
                  <span className={`status-pill ${row.status}`}>{row.pill}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
