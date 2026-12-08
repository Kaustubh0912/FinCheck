import { useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import {
  useAccounts,
  useCategories,
  useInfiniteTransactions,
} from "../api/hooks";
import { TransactionItem } from "../components/TransactionItem";
import { AddTransactionSheet } from "../components/AddTransactionSheet";
import { TransactionFilterBar } from "../components/transactions/TransactionFilterBar";
import { useTransactionFilters } from "../components/transactions/useTransactionFilters";
import { currencySymbol, formatDayHeading, formatMoney } from "../lib/format";
import { calculateNetFlow, deduplicateTransactions, groupTransactionsByDay } from "../lib/transaction-list";
import type { Transaction } from "../lib/types";

export function Transactions() {
  const { user } = useAuth();
  const currency = user?.currency ?? "INR";
  const symbol = currencySymbol(currency);
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const [editing, setEditing] = useState<Transaction | null>(null);

  const {
    query,
    setQuery,
    type,
    accountId,
    categoryId,
    activeDatePreset,
    customRangeText,
    setCustomRangeText,
    showCustomDate,
    minAmountInput,
    setMinAmountInput,
    maxAmountInput,
    setMaxAmountInput,
    showAmountInputs,
    setShowAmountInputs,
    updateFilter,
    handleDatePresetChange,
    handleResetFilters,
    filters,
    activeFilterCount,
    hasAnyFilter,
  } = useTransactionFilters();

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteTransactions(filters, 40);

  const txns = useMemo(() => {
    const raw = data?.pages.flatMap((page) => page.items) ?? [];
    return deduplicateTransactions(raw);
  }, [data]);

  const totalCount = data?.pages[0]?.totalCount;

  const groups = useMemo(() => {
    return groupTransactionsByDay(txns);
  }, [txns]);

  const loadedNet = useMemo(() => {
    return calculateNetFlow(txns);
  }, [txns]);

  const countForPlural = totalCount !== undefined ? totalCount : txns.length;
  const txnNoun = countForPlural === 1 ? "transaction" : "transactions";

  return (
    <div className="page">
      <header className="page-head">
        <h1>Activity</h1>
      </header>

      <TransactionFilterBar
        symbol={symbol}
        accounts={accounts}
        categories={categories}
        query={query}
        onQueryChange={setQuery}
        onClearQuery={() => {
          setQuery("");
          updateFilter("q", "", { replace: true });
        }}
        type={type}
        accountId={accountId}
        categoryId={categoryId}
        activeDatePreset={activeDatePreset}
        customRangeText={customRangeText}
        onCustomRangeChange={setCustomRangeText}
        showCustomDate={showCustomDate}
        minAmountInput={minAmountInput}
        onMinAmountChange={setMinAmountInput}
        maxAmountInput={maxAmountInput}
        onMaxAmountChange={setMaxAmountInput}
        showAmountInputs={showAmountInputs}
        onToggleAmountInputs={() => setShowAmountInputs((prev) => !prev)}
        activeFilterCount={activeFilterCount}
        hasAnyFilter={hasAnyFilter}
        onUpdateFilter={updateFilter}
        onDatePresetChange={handleDatePresetChange}
        onResetFilters={handleResetFilters}
      />

      {hasAnyFilter && (
        <div className="search-results-summary">
          <span className="search-results-count">
            Showing {txns.length}
            {totalCount !== undefined ? ` of ${totalCount}` : ""}{" "}
            {txnNoun}
          </span>
          {txns.length > 0 && (
            <span
              className={`search-results-net ${
                loadedNet > 0 ? "amt-income" : loadedNet < 0 ? "amt-expense" : ""
              }`}
            >
              {hasNextPage ? "Loaded net: " : "Net: "}
              {loadedNet > 0 ? "+" : loadedNet < 0 ? "−" : ""}
              {formatMoney(Math.abs(loadedNet), currency)}
            </span>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="loading-dots-container">
          <div className="loading-dots">
            <span />
            <span />
            <span />
          </div>
        </div>
      ) : groups.length === 0 ? (
        <p className="muted center pad">
          {hasAnyFilter
            ? "No transactions match your search and filters."
            : "No transactions yet. Tap the + button to add your first one."}
        </p>
      ) : (
        <div className="fade-in">
          {groups.map(([day, items]) => {
            const dayTotal = calculateNetFlow(items);
            return (
              <section key={day} className="day-group">
                <div className="day-head">
                  <span>{formatDayHeading(day)}</span>
                  {dayTotal !== 0 && (
                    <span className={dayTotal > 0 ? "amt-income" : "amt-expense"}>
                      {dayTotal > 0 ? "+" : "−"}
                      {formatMoney(Math.abs(dayTotal), currency)}
                    </span>
                  )}
                </div>
                <div className="txn-list">
                  {items.map((t) => (
                    <TransactionItem
                      key={t.id}
                      txn={t}
                      currency={currency}
                      onClick={() => setEditing(t)}
                    />
                  ))}
                </div>
              </section>
            );
          })}

          {hasNextPage && (
            <div className="load-more-wrap" style={{ margin: "24px 0 32px", textAlign: "center" }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                style={{
                  minWidth: "190px",
                  margin: "0 auto",
                  padding: "10px 18px",
                  fontSize: "0.9rem",
                }}
              >
                {isFetchingNextPage ? (
                  <span>Loading older transactions…</span>
                ) : (
                  <span>Load older transactions</span>
                )}
              </button>
              {totalCount !== undefined && (
                <p className="muted" style={{ fontSize: "0.78rem", marginTop: "8px" }}>
                  Showing {txns.length} of {totalCount} {txnNoun}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <AddTransactionSheet
        open={!!editing}
        editing={editing ?? undefined}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
