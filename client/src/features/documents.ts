import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend, apiUpload } from "@/lib/api";
import type { DocumentItem } from "@/types";

export function useDocuments(universityId: string | undefined, category?: string) {
  return useQuery({
    queryKey: ["documents", universityId, category ?? "all"],
    queryFn: () =>
      apiGet<DocumentItem[]>(
        `/documents?universityId=${universityId}${category ? `&category=${category}` : ""}`
      ),
    enabled: !!universityId,
  });
}

export function useUploadDocument(universityId: string, category?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, name, batchId }: { file: File; name?: string; batchId?: string }) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("universityId", universityId);
      if (name) formData.append("name", name);
      if (batchId) formData.append("batchId", batchId);
      if (category) formData.append("category", category);
      return apiUpload<DocumentItem>("/documents", formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents", universityId] });
      queryClient.invalidateQueries({ queryKey: ["universities", universityId, "activity"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteDocument(universityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiSend("DELETE", `/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents", universityId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function documentDownloadUrl(id: string) {
  return `/api/documents/${id}/download`;
}
