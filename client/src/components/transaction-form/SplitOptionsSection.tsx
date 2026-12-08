import { Icon } from "../../lib/icons";

interface SplitOptionsSectionProps {
  splitMode: "equal" | "unequal";
  onSplitModeChange: (mode: "equal" | "unequal") => void;
  numPeople: number;
  onNumPeopleChange: (updater: (n: number) => number) => void;
  amount: string;
  myShare: string;
  onMyShareChange: (value: string) => void;
  symbol: string;
}

export function SplitOptionsSection({
  splitMode,
  onSplitModeChange,
  numPeople,
  onNumPeopleChange,
  amount,
  myShare,
  onMyShareChange,
  symbol,
}: SplitOptionsSectionProps) {
  return (
    <div className="txn-section">
      <div className="txn-split-toggle">
        <button
          type="button"
          className={splitMode === "equal" ? "active" : ""}
          onClick={() => onSplitModeChange("equal")}
        >
          <Icon name="equals" /> Equal
        </button>
        <button
          type="button"
          className={splitMode === "unequal" ? "active" : ""}
          onClick={() => onSplitModeChange("unequal")}
        >
          <Icon name="sliders" /> Unequal
        </button>
      </div>

      {splitMode === "equal" ? (
        <div className="txn-stepper-field">
          <label className="field-label">Number of people (including you)</label>
          <div className="txn-stepper">
            <button
              type="button"
              className="txn-stepper-btn"
              onClick={() => onNumPeopleChange((n) => Math.max(2, n - 1))}
              disabled={numPeople <= 2}
            >
              <Icon name="minus" />
            </button>
            <span className="txn-stepper-count">{numPeople}</span>
            <button
              type="button"
              className="txn-stepper-btn"
              onClick={() => onNumPeopleChange((n) => n + 1)}
            >
              <Icon name="plus" />
            </button>
          </div>
          {amount && Number(amount) > 0 && (
            <div className="txn-share-badge">
              Your share: {symbol}{(Number(amount) / numPeople).toFixed(2)}
            </div>
          )}
        </div>
      ) : (
        <div className="txn-my-share">
          <label className="field-label">My share</label>
          <div className="txn-share-input-row">
            <span className="txn-share-symbol">{symbol}</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0"
              value={myShare}
              onChange={(e) => onMyShareChange(e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
