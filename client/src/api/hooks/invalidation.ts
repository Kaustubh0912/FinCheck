import type { QueryClient } from "@tanstack/react-query";

export function invalidateMoney(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["transactions"] });
  qc.invalidateQueries({ queryKey: ["accounts"] });
  qc.invalidateQueries({ queryKey: ["summary"] });
}
