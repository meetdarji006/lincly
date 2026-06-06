import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios";

// Combined: overview + analysis in a single round-trip
export const useOwnerDashboardQuery = (options = {}) => {
  return useQuery({
    queryKey: ["dashboard", "owner"],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/owner");
      return response?.data ?? {};
    },
    staleTime: 1000 * 60 * 20, // match server-side 20-min cache TTL
    ...options,
  });
};

export const useOwnerOverviewQuery = (options = {}) => {
  return useQuery({
    queryKey: ["dashboard", "owner", "overview"],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/owner/overview");
      return response?.data ?? {};
    },
    staleTime: 1000 * 60 * 20,
    ...options,
  });
};

export const useOwnerBatchesQuery = (options = {}) => {
  return useQuery({
    queryKey: ["dashboard", "owner", "batches"],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/owner/batches");
      return response?.data ?? {};
    },
    staleTime: 1000 * 60 * 20,
    ...options,
  });
};

// ── Batch Analysis ──

export const useBatchOverviewQuery = (batchId, options = {}) => {
  return useQuery({
    queryKey: ["dashboard", "batch", batchId, "overview"],
    queryFn: async () => {
      if (!batchId) return null;
      const response = await apiClient.get(`/dashboard/batch/${batchId}/overview`);
      return response?.data ?? null;
    },
    enabled: !!batchId,
    staleTime: 1000 * 60 * 10,
    ...options,
  });
};

export const useBatchAttendanceQuery = (batchId, options = {}) => {
  return useQuery({
    queryKey: ["dashboard", "batch", batchId, "attendance"],
    queryFn: async () => {
      if (!batchId) return null;
      const response = await apiClient.get(`/dashboard/batch/${batchId}/attendance`);
      return response?.data ?? null;
    },
    enabled: !!batchId,
    staleTime: 1000 * 60 * 10,
    ...options,
  });
};

export const useBatchPerformanceQuery = (batchId, options = {}) => {
  return useQuery({
    queryKey: ["dashboard", "batch", batchId, "performance"],
    queryFn: async () => {
      if (!batchId) return null;
      const response = await apiClient.get(`/dashboard/batch/${batchId}/performance`);
      return response?.data ?? null;
    },
    enabled: !!batchId,
    staleTime: 1000 * 60 * 10,
    ...options,
  });
};

export const useBatchAssignmentsQuery = (batchId, options = {}) => {
  return useQuery({
    queryKey: ["dashboard", "batch", batchId, "assignments"],
    queryFn: async () => {
      if (!batchId) return null;
      const response = await apiClient.get(`/dashboard/batch/${batchId}/assignments`);
      return response?.data ?? null;
    },
    enabled: !!batchId,
    staleTime: 1000 * 60 * 10,
    ...options,
  });
};

export const useBatchTeachersQuery = (batchId, options = {}) => {
  return useQuery({
    queryKey: ["dashboard", "batch", batchId, "teachers"],
    queryFn: async () => {
      if (!batchId) return null;
      const response = await apiClient.get(`/dashboard/batch/${batchId}/teachers`);
      return response?.data ?? null;
    },
    enabled: !!batchId,
    staleTime: 1000 * 60 * 10,
    ...options,
  });
};

export const useBatchLeaderboardQuery = (batchId, options = {}) => {
  return useQuery({
    queryKey: ["dashboard", "batch", batchId, "leaderboard"],
    queryFn: async () => {
      if (!batchId) return null;
      const response = await apiClient.get(`/dashboard/batch/${batchId}/leaderboard`);
      return response?.data ?? [];
    },
    enabled: !!batchId,
    staleTime: 1000 * 60 * 5,
    ...options,
  });
};
