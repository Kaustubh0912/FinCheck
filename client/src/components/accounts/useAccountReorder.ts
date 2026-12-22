import { useEffect, useState, type DragEvent } from "react";
import { useAccounts, useReorderAccounts } from "../../api/hooks";
import type { Account } from "../../lib/types";

export interface DragIndicatorState {
  isDragged: boolean;
  dropEdge: "top" | "bottom" | "none";
}

export function useAccountReorder() {
  const {
    data: accounts,
    isLoading,
    isError,
    refetch,
  } = useAccounts();
  const reorderAccounts = useReorderAccounts();
  const [orderedAccounts, setOrderedAccounts] = useState<Account[] | undefined>();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const currentAccounts = orderedAccounts ?? accounts ?? [];

  useEffect(() => {
    if (accounts) {
      setOrderedAccounts(accounts);
    }
  }, [accounts]);

  const handleDragStart = (event: DragEvent, id: string) => {
    event.dataTransfer.effectAllowed = "move";
    setDraggedId(id);
  };

  const handleDragOver = (event: DragEvent, id: string) => {
    event.preventDefault();
    if (id !== dragOverId) setDragOverId(id);
  };

  const handleDragEnd = () => {
    if (draggedId && dragOverId && draggedId !== dragOverId) {
      const next = [...currentAccounts];
      const fromIdx = next.findIndex((account) => account.id === draggedId);
      const toIdx = next.findIndex((account) => account.id === dragOverId);

      if (fromIdx >= 0 && toIdx >= 0) {
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        setOrderedAccounts(next);
        reorderAccounts.mutate(next.map((account, order) => ({ id: account.id, order })));
      }
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const getDragState = (id: string): DragIndicatorState => {
    const isDragged = id === draggedId;
    const isOver = id === dragOverId;
    if (!isOver || !draggedId) {
      return { isDragged, dropEdge: "none" };
    }
    const fromIdx = currentAccounts.findIndex((account) => account.id === draggedId);
    const toIdx = currentAccounts.findIndex((account) => account.id === id);
    const dropEdge = toIdx < fromIdx ? "top" : toIdx > fromIdx ? "bottom" : "none";
    return { isDragged, dropEdge };
  };

  return {
    orderedAccounts: currentAccounts,
    hasData: accounts !== undefined,
    isLoading,
    isError,
    refetch,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    getDragState,
  };
}
