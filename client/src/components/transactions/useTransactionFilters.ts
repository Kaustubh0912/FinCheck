import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { InfiniteTxnFilters } from "../../api/hooks";
import { parseSmartRange, toYmd } from "../../lib/date";
import { detectDatePreset, getPresetRange, type DatePreset } from "../../lib/transaction-filters";
import type { TxnType } from "../../lib/types";

export function useTransactionFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQuery = searchParams.get("q") ?? "";
  const type = (searchParams.get("type") as TxnType | "all") || "all";
  const accountId = searchParams.get("accountId") ?? "";
  const categoryId = searchParams.get("categoryId") ?? "";
  const urlFrom = searchParams.get("from") ?? "";
  const urlTo = searchParams.get("to") ?? "";
  const legacyRange = searchParams.get("range") ?? "";
  const minAmount = searchParams.get("amountMin") ?? "";
  const maxAmount = searchParams.get("amountMax") ?? "";

  const [query, setQuery] = useState(urlQuery);
  const [minAmountInput, setMinAmountInput] = useState(minAmount);
  const [maxAmountInput, setMaxAmountInput] = useState(maxAmount);
  const [customRangeText, setCustomRangeText] = useState("");
  const [showCustomDate, setShowCustomDate] = useState(false);
  const [showAmountInputs, setShowAmountInputs] = useState(Boolean(minAmount || maxAmount));

  // Backward compatibility: migrate legacy ?range= to canonical ?from=&to=
  useEffect(() => {
    if (!urlFrom && !urlTo && legacyRange) {
      const parsed = parseSmartRange(legacyRange);
      if (parsed) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set("from", parsed.from.toISOString());
            next.set("to", parsed.to.toISOString());
            next.delete("range");
            return next;
          },
          { replace: true }
        );
      }
    }
  }, [urlFrom, urlTo, legacyRange, setSearchParams]);

  // Sync local inputs when URL parameters change externally (e.g. browser Back/Forward)
  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    setMinAmountInput(minAmount);
  }, [minAmount]);

  useEffect(() => {
    setMaxAmountInput(maxAmount);
  }, [maxAmount]);

  useEffect(() => {
    if (urlFrom && urlTo) {
      const preset = detectDatePreset(urlFrom, urlTo);
      if (preset === "custom") {
        setShowCustomDate(true);
        const f = new Date(urlFrom);
        const t = new Date(urlTo);
        if (!isNaN(f.getTime()) && !isNaN(t.getTime())) {
          setCustomRangeText(`${toYmd(f)} .. ${toYmd(t)}`);
        }
      } else {
        setShowCustomDate(false);
        setCustomRangeText("");
      }
    } else {
      setShowCustomDate(false);
      setCustomRangeText("");
    }
  }, [urlFrom, urlTo]);

  useEffect(() => {
    if (minAmount || maxAmount) {
      setShowAmountInputs(true);
    }
  }, [minAmount, maxAmount]);

  // Debounce typing into URL query with { replace: true }
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const trimmed = query.trim();
          if (trimmed) {
            next.set("q", trimmed);
          } else {
            next.delete("q");
          }
          if (next.get("q") === prev.get("q")) return prev;
          return next;
        },
        { replace: true }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [query, setSearchParams]);

  // Debounce amount inputs into URL parameters with { replace: true }
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const minTrimmed = minAmountInput.trim();
          const maxTrimmed = maxAmountInput.trim();

          if (minTrimmed) next.set("amountMin", minTrimmed);
          else next.delete("amountMin");

          if (maxTrimmed) next.set("amountMax", maxTrimmed);
          else next.delete("amountMax");

          if (
            next.get("amountMin") === prev.get("amountMin") &&
            next.get("amountMax") === prev.get("amountMax")
          ) {
            return prev;
          }
          return next;
        },
        { replace: true }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [minAmountInput, maxAmountInput, setSearchParams]);

  const activeDatePreset = useMemo<DatePreset>(() => {
    return detectDatePreset(urlFrom, urlTo);
  }, [urlFrom, urlTo]);

  // Debounce typing in custom date range input with { replace: true }
  useEffect(() => {
    if (!showCustomDate && activeDatePreset !== "custom") return;
    const timer = setTimeout(() => {
      const trimmed = customRangeText.trim();
      if (!trimmed) {
        setSearchParams(
          (prev) => {
            if (!prev.has("from") && !prev.has("to")) return prev;
            const next = new URLSearchParams(prev);
            next.delete("from");
            next.delete("to");
            return next;
          },
          { replace: true }
        );
        return;
      }
      const parsed = parseSmartRange(trimmed);
      if (parsed) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            const fromIso = parsed.from.toISOString();
            const toIso = parsed.to.toISOString();
            if (next.get("from") === fromIso && next.get("to") === toIso) return prev;
            next.set("from", fromIso);
            next.set("to", toIso);
            return next;
          },
          { replace: true }
        );
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [customRangeText, showCustomDate, activeDatePreset, setSearchParams]);

  function updateFilter(
    key: string,
    value: string,
    options: { replace?: boolean } = { replace: false }
  ) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value && value !== "all") {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      },
      { replace: options.replace ?? false }
    );
  }

  function updateMultipleFilters(
    updates: Record<string, string | null | undefined>,
    options: { replace?: boolean } = { replace: false }
  ) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(updates)) {
          if (v && v !== "all") {
            next.set(k, v);
          } else {
            next.delete(k);
          }
        }
        return next;
      },
      { replace: options.replace ?? false }
    );
  }

  function handleDatePresetChange(val: string) {
    if (val === "custom") {
      setShowCustomDate(true);
      return;
    }
    setShowCustomDate(false);
    setCustomRangeText("");
    const range = getPresetRange(val as DatePreset);
    if (!range.from && !range.to) {
      updateMultipleFilters({ from: null, to: null }, { replace: false });
    } else {
      updateMultipleFilters({ from: range.from, to: range.to }, { replace: false });
    }
  }

  function handleResetFilters() {
    setQuery("");
    setCustomRangeText("");
    setMinAmountInput("");
    setMaxAmountInput("");
    setShowCustomDate(false);
    setShowAmountInputs(false);
    setSearchParams(new URLSearchParams(), { replace: false });
  }

  const minMinor = minAmount && !isNaN(Number(minAmount)) ? Math.round(Number(minAmount) * 100) : undefined;
  const maxMinor = maxAmount && !isNaN(Number(maxAmount)) ? Math.round(Number(maxAmount) * 100) : undefined;

  const filters: InfiniteTxnFilters = useMemo(
    () => ({
      q: urlQuery.trim() || undefined,
      type: type === "all" ? undefined : type,
      accountId: accountId || undefined,
      categoryId: categoryId || undefined,
      from: urlFrom || undefined,
      to: urlTo || undefined,
      amountMin: minMinor,
      amountMax: maxMinor,
    }),
    [urlQuery, type, accountId, categoryId, urlFrom, urlTo, minMinor, maxMinor]
  );

  const activeFilterCount =
    (type !== "all" ? 1 : 0) +
    (accountId ? 1 : 0) +
    (categoryId ? 1 : 0) +
    (urlFrom || urlTo ? 1 : 0) +
    (minAmount.trim() ? 1 : 0) +
    (maxAmount.trim() ? 1 : 0);

  const hasAnyFilter = Boolean(urlQuery.trim()) || activeFilterCount > 0;

  return {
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
  };
}
