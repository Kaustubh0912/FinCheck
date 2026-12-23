import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  useAccounts,
  useCategories,
  useDeleteTransaction,
  useSaveTransaction,
} from "../../api/hooks";
import { errMessage } from "../../api/client";
import { useDelayedPending } from "../../lib/useDelayedPending";
import type { Transaction, TxnType } from "../../lib/types";

import type { TransactionFormDraft } from "../command-palette/commandItems";

interface Options {
  open: boolean;
  onClose: () => void;
  editing?: Transaction;
  initialValues?: TransactionFormDraft;
}

function todayInput(value?: string) {
  const date = value ? new Date(value) : new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function sanitizeDecimalInput(value: string) {
  const normalized = value.replace(/[^0-9.]/g, "");
  const parts = normalized.split(".");
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : normalized;
}

export function useTransactionForm({ open, onClose, editing, initialValues }: Options) {
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const saveTxn = useSaveTransaction();
  const deleteTxn = useDeleteTransaction();

  const isSaving = saveTxn.isPending;
  const delayedSavePending = useDelayedPending(isSaving);

  const [type, setType] = useState<TxnType>("expense");
  const [amount, setAmount] = useState("");
  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(todayInput());
  const [note, setNote] = useState("");
  const [excludeFromBudget, setExcludeFromBudget] = useState(false);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  const liveAccounts = useMemo(
    () => accounts.filter((account) => !account.archived && account.type !== "savings"),
    [accounts]
  );
  const catsForType = useMemo(
    () => categories.filter((category) => category.kind === (type === "income" ? "income" : "expense")),
    [categories, type]
  );

  const numericAmount = Number(amount);
  const hasAmount = !isNaN(numericAmount) && numericAmount > 0;
  const hasAccount =
    type === "income" || type === "reimbursement"
      ? !!toAccountId
      : type === "expense" || type === "saving"
      ? !!fromAccountId
      : type === "transfer"
      ? !!fromAccountId && !!toAccountId && fromAccountId !== toAccountId
      : false;
  const canSubmit = hasAmount && hasAccount;

  function getMissingHint() {
    if (!hasAmount) return "Enter an amount greater than zero";
    if (type === "transfer" && fromAccountId === toAccountId) return "Select two different accounts";
    if (!hasAccount) return "Select an account";
    return "";
  }

  // Initialise the form each time the sheet opens, matching the original reset behavior.
  useEffect(() => {
    if (!open) return;
    setSavedMessage("");
    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount / 100));
      setFromAccountId(editing.fromAccountId ?? "");
      setToAccountId(editing.toAccountId ?? "");
      setCategoryId(editing.categoryId ?? "");
      setDate(todayInput(editing.date));
      setNote(editing.note);
      setExcludeFromBudget(editing.excludeFromBudget ?? false);
    } else {
      const nextType = initialValues?.type ?? "expense";
      const nextFrom = initialValues?.fromAccountId ?? liveAccounts[0]?.id ?? "";
      const fallbackTo =
        liveAccounts.find((account) => account.id !== nextFrom)?.id ?? liveAccounts[1]?.id ?? "";
      const nextTo = initialValues?.toAccountId ?? (nextType === "transfer" ? fallbackTo : liveAccounts[1]?.id ?? liveAccounts[0]?.id ?? "");
      setType(nextType);
      setAmount(initialValues?.amount ? sanitizeDecimalInput(initialValues.amount) : "");
      setFromAccountId(nextFrom);
      setToAccountId(nextTo);
      setCategoryId(initialValues?.categoryId ?? "");
      setDate(initialValues?.date ?? todayInput());
      setNote(initialValues?.note ?? "");
      setExcludeFromBudget(false);
    }
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!savedMessage) return;
    const timeout = window.setTimeout(() => setSavedMessage(""), 3000);
    return () => window.clearTimeout(timeout);
  }, [savedMessage]);

  function handleSaved() {
    setSavedMessage(editing ? "Changes saved" : "Transaction added");
    onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setError("");
    const value = Number(amount);
    if (!value || value <= 0) return setError("Enter an amount greater than zero.");

    if (type !== "income" && !fromAccountId) return setError("Choose the account to take money from.");
    if (type !== "expense" && !toAccountId) return setError("Choose the account to add money to.");
    if (type === "transfer" && fromAccountId === toAccountId) return setError("Pick two different accounts.");

    saveTxn.mutate(
      {
        id: editing?.id,
        type,
        amount: value,
        date: new Date(date + "T12:00:00").toISOString(),
        note: note.trim(),
        categoryId: type === "transfer" ? null : categoryId || null,
        fromAccountId: type === "income" ? null : fromAccountId,
        toAccountId: type === "expense" ? null : toAccountId,
        excludeFromBudget,
      },
      {
        onSuccess: handleSaved,
        onError: (requestError) => setError(errMessage(requestError)),
      }
    );
  }

  function remove() {
    if (!editing) return;
    deleteTxn.mutate(editing.id, {
      onSuccess: () => onClose(),
      onError: (requestError) => setError(errMessage(requestError)),
    });
  }

  function changeType(nextType: TxnType) {
    setType(nextType);
    setCategoryId("");
  }

  return {
    type,
    amount,
    fromAccountId,
    toAccountId,
    categoryId,
    date,
    note,
    excludeFromBudget,
    error,
    savedMessage,
    setFromAccountId,
    setToAccountId,
    setCategoryId,
    setDate,
    setNote,
    setExcludeFromBudget,
    changeType,
    changeAmount: (value: string) => setAmount(sanitizeDecimalInput(value)),
    liveAccounts,
    catsForType,
    isSaving,
    delayedSavePending,
    deleteIsPending: deleteTxn.isPending,
    canSubmit,
    missingHint: getMissingHint(),
    submit,
    remove,
  };
}
