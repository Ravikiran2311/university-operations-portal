import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NoteInput } from "@shared/validation";
import { apiGet, apiSend } from "@/lib/api";
import type { NoteItem } from "@/types";

export function useNotes(universityId: string | undefined) {
  return useQuery({
    queryKey: ["notes", universityId],
    queryFn: () => apiGet<NoteItem[]>(`/notes?universityId=${universityId}`),
    enabled: !!universityId,
  });
}

export function useCreateNote(universityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NoteInput) => apiSend<NoteItem>("POST", "/notes", { ...input, universityId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes", universityId] });
      queryClient.invalidateQueries({ queryKey: ["universities", universityId, "activity"] });
    },
  });
}

export function useDeleteNote(universityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiSend("DELETE", `/notes/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notes", universityId] }),
  });
}
