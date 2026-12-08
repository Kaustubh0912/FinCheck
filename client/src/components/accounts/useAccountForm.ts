import { useEffect, useState } from "react";
import { errMessage } from "../../api/client";
import { useDeleteAccount, useSaveAccount } from "../../api/hooks";
import { accountTypeIcon } from "../../lib/icons";
import type { Account, AccountType } from "../../lib/types";
import { useDelayedPending } from "../../lib/useDelayedPending";

export const ACCOUNT_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#16a34a",
  "#0ea5e9",
  "#14b8a6",
  "#64748b",
];

function sanitizeDecimal(value: string): string {
  const normalized = value.replace(/[^0-9.]/g, "");
  const parts = normalized.split(".");
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : normalized;
}

export function useAccountForm({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing?: Account;
}) {
  const save = useSaveAccount();
  const del = useDeleteAccount();
  const delayedSavePending = useDelayedPending(save.isPending);

  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("bank");
  const [icon, setIcon] = useState("bank");
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [openingBalance, setOpeningBalance] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [archived, setArchived] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = name.trim().length > 0;

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setType(editing.type);
      setIcon(editing.icon);
      setColor(editing.color);
      setOpeningBalance(String(editing.openingBalance / 100));
      setGoalTarget(editing.goalTarget ? String(editing.goalTarget / 100) : "");
      setArchived(editing.archived);
    } else {
      setName("");
      setType("bank");
      setIcon("bank");
      setColor(ACCOUNT_COLORS[0]);
      setOpeningBalance("");
      setGoalTarget("");
      setArchived(false);
    }
    setError("");
  }, [open, editing]);

  function changeType(nextType: AccountType) {
    setType(nextType);
    if (!editing) setIcon(accountTypeIcon(nextType));
  }

  function submit() {
    setError("");
    if (!canSubmit) return setError("Give the account a name.");
    save.mutate(
      {
        id: editing?.id,
        name: name.trim(),
        type,
        icon,
        color,
        openingBalance: Number(openingBalance) || 0,
        goalTarget: goalTarget ? Number(goalTarget) : null,
        ...(editing ? { archived } : {}),
      },
      { onSuccess: () => onClose(), onError: (e) => setError(errMessage(e)) }
    );
  }

  function remove() {
    if (!editing) return;
    if (!window.confirm("Are you sure you want to delete this account?")) return;
    del.mutate(editing.id, { onSuccess: () => onClose(), onError: (e) => setError(errMessage(e)) });
  }

  return {
    name,
    setName,
    type,
    changeType,
    icon,
    setIcon,
    color,
    setColor,
    openingBalance,
    changeOpeningBalance: (value: string) => setOpeningBalance(sanitizeDecimal(value)),
    goalTarget,
    changeGoalTarget: (value: string) => setGoalTarget(sanitizeDecimal(value)),
    archived,
    setArchived,
    error,
    canSubmit,
    isSaving: save.isPending,
    delayedSavePending,
    isDeleting: del.isPending,
    submit,
    remove,
  };
}
