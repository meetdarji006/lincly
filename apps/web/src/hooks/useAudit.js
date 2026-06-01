import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getAuditLogsAPI } from "@/api/audit";

export const useAuditLogsQuery = ({ page = 1, limit = 20, entityType, actorId, action, from, to } = {}) => {
  return useQuery({
    queryKey: ["audit-logs", { page, limit, entityType, actorId, action, from, to }],
    queryFn: () => getAuditLogsAPI({ page, limit, entityType, actorId, action, from, to }),
    select: (data) => ({
      items:      data.items      ?? [],
      total:      data.total      ?? 0,
      totalPages: data.totalPages ?? 1,
      page:       data.page       ?? page,
      limit:      data.limit      ?? limit,
    }),
    placeholderData: keepPreviousData,
    staleTime: 10_000, // 10s is reasonable for audit trail
  });
};
