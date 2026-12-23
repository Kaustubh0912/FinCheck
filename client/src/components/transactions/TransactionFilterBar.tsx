import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Icon } from "../../lib/icons";
import type { DatePreset } from "../../lib/transaction-filters";
import type { Account, Category, TxnType } from "../../lib/types";
import { Dropdown, type DropdownOption } from "../Dropdown";
import { SmartRangeInput } from "../SmartRangeInput";

const TYPE_FILTERS: { key: TxnType | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "expense", label: "Expense" },
  { key: "income", label: "Income" },
  { key: "transfer", label: "Transfer" },
  { key: "saving", label: "Saving" },
];

const DATE_PRESET_OPTIONS: DropdownOption[] = [
  { value: "all", label: "All time" },
  { value: "this_month", label: "This month" },
  { value: "last_30_days", label: "Last 30 days" },
  { value: "this_year", label: "This year" },
  { value: "custom", label: "Custom range…" },
];

interface TransactionFilterBarProps {
  symbol: string;
  accounts: Account[];
  categories: Category[];
  query: string;
  onQueryChange: (value: string) => void;
  onClearQuery: () => void;
  type: TxnType | "all";
  accountId: string;
  categoryId: string;
  activeDatePreset: DatePreset;
  customRangeText: string;
  onCustomRangeChange: (value: string) => void;
  showCustomDate: boolean;
  minAmountInput: string;
  onMinAmountChange: (value: string) => void;
  maxAmountInput: string;
  onMaxAmountChange: (value: string) => void;
  showAmountInputs: boolean;
  onToggleAmountInputs: () => void;
  activeFilterCount: number;
  hasAnyFilter: boolean;
  onUpdateFilter: (key: string, value: string, options?: { replace?: boolean }) => void;
  onDatePresetChange: (value: string) => void;
  onResetFilters: () => void;
}

export function TransactionFilterBar({
  symbol,
  accounts,
  categories,
  query,
  onQueryChange,
  onClearQuery,
  type,
  accountId,
  categoryId,
  activeDatePreset,
  customRangeText,
  onCustomRangeChange,
  showCustomDate,
  minAmountInput,
  onMinAmountChange,
  maxAmountInput,
  onMaxAmountChange,
  showAmountInputs,
  onToggleAmountInputs,
  activeFilterCount,
  hasAnyFilter,
  onUpdateFilter,
  onDatePresetChange,
  onResetFilters,
}: TransactionFilterBarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleOpenSearch = () => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    };
    window.addEventListener("fincheck:open-search", handleOpenSearch);
    return () => window.removeEventListener("fincheck:open-search", handleOpenSearch);
  }, []);

  useEffect(() => {
    const state = location.state as { focusSearch?: boolean } | null;
    if (!state?.focusSearch) return;
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location.pathname, location.search, location.state, navigate]);

  return (
    <>
      <div className="search-bar-wrapper">
        <span className="search-icon-left" aria-hidden="true">
          <Icon name="search" />
        </span>
        <input
          ref={searchInputRef}
          className="input search-input"
          type="search"
          placeholder="Search notes or descriptions…"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          aria-label="Search transactions"
        />
        {query && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={onClearQuery}
            aria-label="Clear search text"
          >
            <Icon name="close" />
          </button>
        )}
      </div>

      <div className="search-type-strip" role="group" aria-label="Transaction type filter">
        {TYPE_FILTERS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`search-type-chip ${type === t.key ? "active" : ""}`}
            onClick={() => onUpdateFilter("type", t.key, { replace: false })}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="search-filter-bar">
        <div className="filter-bar-item">
          <Dropdown
            ariaLabel="Filter by account"
            value={accountId}
            onChange={(val) => onUpdateFilter("accountId", val, { replace: false })}
            options={[
              { value: "", label: "All accounts" },
              ...accounts.map((a) => ({ value: a.id, label: a.name, icon: a.icon })),
            ]}
          />
        </div>

        <div className="filter-bar-item">
          <Dropdown
            ariaLabel="Filter by category"
            value={categoryId}
            onChange={(val) => onUpdateFilter("categoryId", val, { replace: false })}
            options={[
              { value: "", label: "All categories" },
              ...categories.map((c) => ({ value: c.id, label: c.name, icon: c.icon })),
            ]}
          />
        </div>

        <div className="filter-bar-item">
          <Dropdown
            ariaLabel="Filter by date range"
            value={activeDatePreset}
            onChange={onDatePresetChange}
            options={DATE_PRESET_OPTIONS}
          />
        </div>

        <button
          type="button"
          className={`btn-filter-chip ${minAmountInput || maxAmountInput || showAmountInputs ? "active" : ""}`}
          onClick={onToggleAmountInputs}
          aria-expanded={showAmountInputs}
        >
          <Icon name="sliders" />
          <span>
            {minAmountInput || maxAmountInput
              ? `${minAmountInput ? `${symbol}${minAmountInput}` : `${symbol}0`} – ${maxAmountInput ? `${symbol}${maxAmountInput}` : "∞"}`
              : "Amount"}
          </span>
        </button>

        {hasAnyFilter && (
          <button
            type="button"
            className="btn-filter-clear"
            onClick={onResetFilters}
            aria-label="Reset all search and filters"
          >
            <Icon name="close" />
            <span>Reset</span>
            {activeFilterCount > 0 && (
              <span className="filter-clear-badge">{activeFilterCount}</span>
            )}
          </button>
        )}
      </div>

      {(showCustomDate || activeDatePreset === "custom" || showAmountInputs || minAmountInput || maxAmountInput) && (
        <div className="search-secondary-panel fade-in">
          {(showCustomDate || activeDatePreset === "custom") && (
            <SmartRangeInput
              label="Custom Date Range (e.g. 1.1..t or 1.11..30.11)"
              value={customRangeText}
              onChange={onCustomRangeChange}
            />
          )}

          {(showAmountInputs || minAmountInput || maxAmountInput) && (
            <div className="field">
              <label className="field-label">Amount Range ({symbol})</label>
              <div className="search-amount-row">
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input"
                  placeholder={`Min (${symbol})`}
                  value={minAmountInput}
                  onChange={(e) => onMinAmountChange(e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input"
                  placeholder={`Max (${symbol})`}
                  value={maxAmountInput}
                  onChange={(e) => onMaxAmountChange(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
