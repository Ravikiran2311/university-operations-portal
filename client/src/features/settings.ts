import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import type { Lookup } from "@/types";

export type LookupResource = "states" | "programs" | "university-types";

export function useLookup(resource: LookupResource) {
  return useQuery({
    queryKey: ["settings", resource],
    queryFn: () => apiGet<Lookup[]>(`/settings/${resource}`),
  });
}

export function useCreateLookup(resource: LookupResource) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => apiSend<Lookup>("POST", `/settings/${resource}`, { name }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings", resource] }),
  });
}

export function useProgramManagers() {
  return useQuery({
    queryKey: ["settings", "program-managers"],
    queryFn: () => apiGet<Lookup[]>("/settings/program-managers"),
  });
}

export function useDeleteLookup(resource: LookupResource) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiSend("DELETE", `/settings/${resource}/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings", resource] }),
  });
}
