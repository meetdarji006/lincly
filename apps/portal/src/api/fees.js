import { apiClient } from "@/lib/axios";

export const getFeesAPI = async ({ batchId, feePeriod, search = "", status = "", page = 1, limit = 20 }) => {
  const params = new URLSearchParams({ batchId, feePeriod, page: String(page), limit: String(limit) });
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  const res = await apiClient.get(`/fees?${params.toString()}`);
  return res.data;
};
