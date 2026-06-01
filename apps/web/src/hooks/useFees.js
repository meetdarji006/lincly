import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { getFeesAPI, setBulkFeeAPI, updateFeeAPI, createFeeAPI } from "@/api/fees";
import { toast } from "@/stores/toast-store";

export const useFeesQuery = ({ batchId, feePeriod, search = "", status = "", page = 1, limit = 20 }) => {
  return useQuery({
    queryKey: ["fees", batchId, feePeriod, search, status, page, limit],
    queryFn: () => getFeesAPI({ batchId, feePeriod, search, status, page, limit }),
    enabled: Boolean(batchId && feePeriod),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
};

export const useSetBulkFeeMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: setBulkFeeAPI,
    onSuccess: (_, vars) => {
      toast.success("Fee set for all students");
      qc.invalidateQueries({ queryKey: ["fees", vars.batchId, vars.feePeriod] });
    },
    onError: (e) => toast.error(e?.response?.data?.error?.message || "Failed to set fee"),
  });
};

export const useUpdateFeeMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateFeeAPI,
    onSuccess: () => {
      toast.success("Fee updated");
      qc.invalidateQueries({ queryKey: ["fees"] });
    },
    onError: (e) => toast.error(e?.response?.data?.error?.message || "Failed to update fee"),
  });
};

export const useCreateFeeMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createFeeAPI,
    onSuccess: () => {
      toast.success("Fee record created");
      qc.invalidateQueries({ queryKey: ["fees"] });
    },
    onError: (e) => toast.error(e?.response?.data?.error?.message || "Failed to create fee record"),
  });
};
