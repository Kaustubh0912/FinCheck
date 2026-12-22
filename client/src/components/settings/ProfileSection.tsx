import { CharCount } from "../CharCount";
import { currencySymbol } from "../../lib/format";

interface ProfileSectionProps {
  name: string;
  onNameChange: (value: string) => void;
  email: string;
  budgetInput: string;
  onBudgetInputChange: (value: string) => void;
  savingProfile: boolean;
  delayedSavingProfile: boolean;
  profileMsg: string;
  onSaveProfile: () => void;
}

export function ProfileSection({
  name,
  onNameChange,
  email,
  budgetInput,
  onBudgetInputChange,
  savingProfile,
  delayedSavingProfile,
  profileMsg,
  onSaveProfile,
}: ProfileSectionProps) {
  return (
    <section className="card card-panel">
      <h2 className="card-title">Profile</h2>
      <div className="field">
        <div className="field-header">
          <label className="field-label" htmlFor="settings-name">Name</label>
          <CharCount current={name.length} max={80} />
        </div>
        <input
          id="settings-name"
          name="name"
          className="input"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          maxLength={80}
          autoComplete="name"
        />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="settings-email">Email</label>
        <input id="settings-email" name="email" className="input" value={email} disabled />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="settings-budget">Monthly budget</label>
        <div className="amount-field small">
          <span className="amount-symbol">{currencySymbol()}</span>
          <input
            id="settings-budget"
            name="monthlyBudget"
            type="number"
            inputMode="decimal"
            placeholder="0"
            value={budgetInput}
            onChange={(e) => onBudgetInputChange(e.target.value)}
            aria-describedby="settings-budget-hint"
          />
        </div>
        <p id="settings-budget-hint" className="date-hint">Your total monthly spending limit in INR.</p>
      </div>
      <button type="button" className="btn btn-primary" onClick={onSaveProfile} disabled={savingProfile || !name.trim()}>
        {delayedSavingProfile ? "Saving…" : "Save profile"}
      </button>
      {profileMsg && (
        <p
          className={profileMsg === "Saved" ? "form-success" : "form-error"}
          role={profileMsg === "Saved" ? "status" : "alert"}
        >
          {profileMsg}
        </p>
      )}
    </section>
  );
}
