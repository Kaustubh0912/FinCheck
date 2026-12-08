import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../client";
import type { Account } from "../../lib/types";

export interface AccountInput {
  name: string;
  type: string;
  openingBalance: number;
  goalTarget: number | null;
  color: string;
  icon: string;
  archived?: boolean;
}

export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: async () => (await api.get<Account[]>("/accounts")).data,
  });
}

export function useSaveAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<AccountInput> & { id?: string }) =>
      id
        ? (await api.patch<Account>(`/accounts/${id}`, data)).data
        : (await api.post<Account>("/accounts", data)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["accounts"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/accounts/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["accounts"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

export function useReorderAccounts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updates: { id: string; order: number }[]) =>
      await api.patch("/accounts/reorder", { updates }),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["accounts"] });
      const previousAccounts = qc.getQueryData<Account[]>(["accounts"]);
      return { previousAccounts };
    },
    onError: (_err, _updates, context) => {
      if (context?.previousAccounts) {
        qc.setQueryData(["accounts"], context.previousAccounts);
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["accounts"] }),
  });
}
