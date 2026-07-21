import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BatchInput, SemesterFeeItemInput } from "@shared/validation";
import { apiGet, apiSend, apiUpload } from "@/lib/api";
import type { Batch, BatchListItem, FeeMatrixPreview, SemesterFeeItem } from "@/types";

export function useAllBatches() {
  return useQuery({
    queryKey: ["batches"],
    queryFn: () => apiGet<BatchListItem[]>("/batches"),
  });
}

export function useUniversityBatches(universityId: string | undefined) {
  return useQuery({
    queryKey: ["batches", "byUniversity", universityId],
    queryFn: () => apiGet<Batch[]>(`/batches?universityId=${universityId}`),
    enabled: !!universityId,
  });
}

function invalidateForUniversity(queryClient: ReturnType<typeof useQueryClient>, universityId: string) {
  queryClient.invalidateQueries({ queryKey: ["universities", universityId] });
  queryClient.invalidateQueries({ queryKey: ["batches"] });
}

export function useCreateBatch(universityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BatchInput) => apiSend<Batch>("POST", "/batches", { ...input, universityId }),
    onSuccess: () => invalidateForUniversity(queryClient, universityId),
  });
}

export function useUpdateBatch(universityId: string, batchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<BatchInput>) => apiSend<Batch>("PATCH", `/batches/${batchId}`, input),
    onSuccess: () => invalidateForUniversity(queryClient, universityId),
  });
}

/** Replaces the entire semester fee matrix for a batch in one call. */
export function useSaveFeeMatrix(universityId: string, batchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: SemesterFeeItemInput[]) =>
      apiSend<SemesterFeeItem[]>("PUT", `/batches/${batchId}/fee-items`, { items }),
    onSuccess: () => invalidateForUniversity(queryClient, universityId),
  });
}

export function usePreviewFeeMatrix() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return apiUpload<FeeMatrixPreview>("/batches/fee-matrix/preview", formData);
    },
  });
}
