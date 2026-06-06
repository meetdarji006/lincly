import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios";
import { useAuthStore } from "@/stores/auth-store";

export const useStudentOverviewQuery = (options = {}) => {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["dashboard", "student", "overview", userId],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/student/overview");
      return response?.data ?? null;
    },
    staleTime: 1000 * 60 * 5,
    ...options,
  });
};

export const useStudentLedgerQuery = (options = {}) => {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["dashboard", "student", "ledger", userId],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/student/ledger");
      return response?.data ?? null;
    },
    staleTime: 1000 * 60 * 2,
    ...options,
  });
};

export const useStudentTestPerformanceQuery = (options = {}) => {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["dashboard", "student", "test-performance", userId],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/student/test-performance");
      return response?.data ?? null;
    },
    staleTime: 1000 * 60 * 5,
    ...options,
  });
};

export const useStudentLeaderboardQuery = (options = {}) => {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["dashboard", "student", "leaderboard", userId],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/student/leaderboard");
      return response?.data ?? null;
    },
    staleTime: 1000 * 60 * 5,
    ...options,
  });
};

// ── Teacher Dashboard ──

export const useTeacherOverviewQuery = (options = {}) => {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["dashboard", "teacher", "overview", userId],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/teacher/overview");
      return response?.data ?? {};
    },
    staleTime: 1000 * 60 * 5,
    ...options,
  });
};

export const useTeacherBatchesQuery = (options = {}) => {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["dashboard", "teacher", "batches", userId],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/teacher/batches");
      return response?.data ?? {};
    },
    staleTime: 1000 * 60 * 5,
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
