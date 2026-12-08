import { useQuery } from "@tanstack/react-query";
import { api } from "../client";
import type { Summary } from "../../lib/types";

export function useSummary(range?: { from: string; to: string }) {
  const params: Record<string, unknown> = { ...range };

  // Pass the client's local midnight to the server for accurate todayExpense calculation
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  params.todayStart = todayStart.toISOString();

  return useQuery({
    queryKey: ["summary", range, params.todayStart],
    queryFn: async () =>
      (await api.get<Summary>("/summary", { params })).data,
  });
}
