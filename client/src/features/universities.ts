import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ContactsInput, UniversityInput } from "@shared/validation";
import { apiGet, apiSend } from "@/lib/api";
import type { ActivityEntry, UniversityDetail, UniversityListItem } from "@/types";

export interface UniversityFilters {
  search?: string;
  state?: string;
  status?: string;
  programManagerId?: string;
  batchYear?: string;
}

function toQuery(filters: UniversityFilters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function useUniversities(filters: UniversityFilters = {}) {
  return useQuery({
    queryKey: ["universities", filters],
    queryFn: () => apiGet<UniversityListItem[]>(`/universities${toQuery(filters)}`),
  });
}

export function useUniversity(id: string | undefined, batchYear?: number) {
  return useQuery({
    queryKey: ["universities", id, batchYear],
    queryFn: () =>
      apiGet<UniversityDetail>(`/universities/${id}${batchYear ? `?batchYear=${batchYear}` : ""}`),
    enabled: !!id,
  });
}

export function useUniversityActivity(id: string | undefined) {
  return useQuery({
    queryKey: ["universities", id, "activity"],
    queryFn: () => apiGet<ActivityEntry[]>(`/universities/${id}/activity`),
    enabled: !!id,
  });
}

export function useCreateUniversity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UniversityInput) => apiSend<UniversityDetail>("POST", "/universities", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["universities"] }),
  });
}

export function useUpdateUniversity(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<UniversityInput>) => apiSend<UniversityDetail>("PATCH", `/universities/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["universities"] });
      queryClient.invalidateQueries({ queryKey: ["universities", id, "activity"] });
    },
  });
}

export function useDeleteUniversity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiSend("DELETE", `/universities/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["universities"] }),
  });
}

export function useUpdateContacts(universityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ContactsInput) => apiSend("PUT", `/universities/${universityId}/contacts`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["universities", universityId] });
      queryClient.invalidateQueries({ queryKey: ["universities", universityId, "activity"] });
    },
  });
}
