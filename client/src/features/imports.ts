import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiSend, apiUpload, apiGet } from "@/lib/api";
import type { ImportPreview, ImportRecord } from "@/types";

export function useImportHistory() {
  return useQuery({
    queryKey: ["imports"],
    queryFn: () => apiGet<ImportRecord[]>("/imports"),
  });
}

export function usePreviewImport() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return apiUpload<ImportPreview>("/imports/preview", formData);
    },
  });
}

export function useCommitImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ importId, mapping }: { importId: string; mapping: Record<string, string | null> }) =>
      apiSend<ImportRecord>("POST", "/imports/commit", { importId, mapping }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["imports"] });
      queryClient.invalidateQueries({ queryKey: ["universities"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiSend("DELETE", `/imports/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["imports"] }),
  });
}
