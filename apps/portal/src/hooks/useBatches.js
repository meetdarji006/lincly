import { useQuery } from "@tanstack/react-query";
import { getBatchByIdAPI, getBatchesAPI } from "@/api/batches";

export const useBatchesQuery = () => {
  return useQuery({
    queryKey: ["batches"],
    queryFn: getBatchesAPI,
    select: (data) => data?.batches ?? [],
  });
};

export const useBatchDetailQuery = (batchId) => {
  return useQuery({
    queryKey: ["batch", batchId],
    queryFn: () => getBatchByIdAPI(batchId),
    select: (data) => data?.batch ?? null,
    enabled: !!batchId,
  });
};
