import { useQuery, keepPreviousData } from "@tanstack/react-query";
import type { ClientSaleSummary } from "@/lib/types";

export function useClientRecentSales(clientName: string, limit: number, enabled: boolean) {
  return useQuery<ClientSaleSummary[]>({
    queryKey: ["client-recent-sales", clientName.trim().toLowerCase(), limit],
    queryFn: async ({ signal }) => {
      const response = await fetch(
        `/api/clients/sales?name=${encodeURIComponent(clientName.trim())}&limit=${limit}`,
        { signal }
      );
      if (!response.ok) {
        throw new Error("No se pudo cargar el resumen del cliente.");
      }
      return (await response.json()) as ClientSaleSummary[];
    },
    enabled: enabled && clientName.trim().length > 0,
    staleTime: 30_000,
    // Keep the current list on screen while a different limit loads
    placeholderData: keepPreviousData,
  });
}
