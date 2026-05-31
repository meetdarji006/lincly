import { apiClient } from "@/lib/axios";

export const getAuditLogsAPI = async ({ page = 1, limit = 20, entityType, actorId, action, from, to } = {}) => {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (entityType) params.set("entityType", entityType);
  if (actorId) params.set("actorId", actorId);
  if (action) params.set("action", action);
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const response = await apiClient.get(`/audit?${params.toString()}`);
  return response.data;
};
