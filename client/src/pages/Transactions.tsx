import { useMemo, useState } from "react";
import {
  useAccounts,
  useCategories,
  useInfiniteTransactions,
} from "../api/hooks";
import { TransactionItem } from "../components/TransactionItem";
import { AddTransactionSheet } from "../components/AddTransactionSheet";
import { EmptyState } from "../components/EmptyState";
import { TransactionFilterBar } from "../components/transactions/TransactionFilterBar";
import { useTransactionFilters } from "../components/transactions/useTransactionFilters";
import { currencySymbol, formatDayHeading, formatMoney } from "../lib/format";
import { Icon } from "../lib/icons";
import { calculateNetFlow, deduplicateTransactions, groupTransactionsByDay } from "../lib/transaction-list";
import type { Transaction } from "../lib/types";

export function Transactions() {
  const symbol = currencySymbol();
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [addOpen, setAddOpen] = useState(false);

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
    isError,
    refetch,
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
    <div className="page activity">
      <header className="page-head">
        <div>
          <p className="hello">Complete ledger</p>
          <h1>Activity</h1>
        </div>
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

      {isError && (
        <div className="status-banner" role="alert">
          <span className="status-banner-msg">
            <Icon name="warning" />
            <span>Could not load transactions right now.</span>
          </span>
          <button type="button" className="btn btn-pill sm" onClick={() => void refetch()}>
            Retry
          </button>
        </div>
      )}

      {hasAnyFilter && !isError && (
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
              {formatMoney(Math.abs(loadedNet))}
            </span>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="skeleton-stack" aria-busy="true" aria-label="Loading transactions">
          <div className="skeleton-line md" />
          <div className="skeleton-line md" />
          <div className="skeleton-line md" />
          <div className="skeleton-line md" />
        </div>
      ) : groups.length === 0 && !isError ? (
        hasAnyFilter ? (
          <EmptyState
            icon="search"
            title="No matching transactions"
            description="Try adjusting your search query, date window, or filters."
            actionLabel="Clear filters"
            onAction={handleResetFilters}
          />
        ) : (
          <EmptyState
            icon="activity"
            title="No transactions yet"
            description="Log your first income, expense, or transfer to build your activity ledger."
            actionLabel="Add transaction"
            onAction={() => setAddOpen(true)}
          />
        )
      ) : (
        <div className="fade-in">
          {groups.map(([day, items]) => {
            const dayTotal = calculateNetFlow(items);
            return (
              <section key={day} className="day-group">
                <div className="day-head-wrap">
                  <div className="day-head">
                    <span>{formatDayHeading(day)}</span>
                    {dayTotal !== 0 && (
                      <span className={dayTotal > 0 ? "amt-income" : "amt-expense"}>
                        {dayTotal > 0 ? "+" : "−"}
                        {formatMoney(Math.abs(dayTotal))}
                      </span>
                    )}
                  </div>
                </div>
                <div className="txn-list">
                  {items.map((t) => (
                    <TransactionItem
                      key={t.id}
                      txn={t}
                      onClick={() => setEditing(t)}
                    />
                  ))}
                </div>
              </section>
            );
          })}

          {hasNextPage && (
            <div className="load-more-wrap">
              <button
                type="button"
                className="btn btn-ghost load-more-btn"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {isFetchingNextPage ? "Loading older transactions…" : "Load older transactions"}
              </button>
              {totalCount !== undefined && (
                <p className="muted load-more-count">
                  Showing {txns.length} of {totalCount} {txnNoun}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <AddTransactionSheet open={addOpen} onClose={() => setAddOpen(false)} />
      <AddTransactionSheet
        open={!!editing}
        editing={editing ?? undefined}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
