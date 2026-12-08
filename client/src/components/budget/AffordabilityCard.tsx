import { useRef, useState } from "react";
import { currencySymbol } from "../../lib/format";
import { Icon } from "../../lib/icons";
import { evaluateAffordability } from "./affordability";

interface AffordabilityCardProps {
  currency: string;
  monthlyBudget: number;
  expense: number;
  todayExpense: number;
  netWorth: number;
}

export function AffordabilityCard({
  currency,
  monthlyBudget,
  expense,
  todayExpense,
  netWorth,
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
    showConsequence && monthlyBudget > 0 && !isNaN(parsedAmount) && parsedAmount > 0
      ? evaluateAffordability({
          amountMajor: parsedAmount,
          monthlyBudget,
          expense,
          todayExpense,
          netWorth,
          currency,
        })
      : null;

  return (
    <section className="card">
      <h2 className="card-title">Can I afford this?</h2>
      <div className="amount-field small">
        <span className="amount-symbol">{currencySymbol(currency)}</span>
        <input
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
          style={{ fontSize: "1.25rem" }}
        />
        <button className="btn btn-pill sm" onClick={handleCheck} style={{ marginLeft: 8, flexShrink: 0 }}>
          Check
        </button>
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
    </section>
  );
}
