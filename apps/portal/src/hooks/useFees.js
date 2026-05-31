import { useQuery } from "@tanstack/react-query";
import { getFeesAPI } from "@/api/fees";
import { toast } from "@/stores/toast-store";

export const useFeesQuery = ({ batchId, feePeriod, search = "", status = "", page = 1, limit = 20 }) => {
  return useQuery({
    queryKey: ["fees", batchId, feePeriod, search, status, page, limit],
    queryFn: () => getFeesAPI({ batchId, feePeriod, search, status, page, limit }),
    enabled: Boolean(batchId && feePeriod),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
};
