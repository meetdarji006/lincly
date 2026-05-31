import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios";

export const useAttendanceQuery = (batchId, date) => {
  return useQuery({
    queryKey: ["attendance", batchId, date],
    queryFn: async () => {
      if (!batchId || !date) return [];
      const response = await apiClient.get(`/attendance/${batchId}?date=${date}`);
      const payload = response?.data;

      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.records)) return payload.records;
      if (Array.isArray(payload?.data)) return payload.data;

      return [];
    },
    enabled: !!batchId && !!date,
  });
};

export const useSaveAttendanceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ batchId, date, records }) => {
      const response = await apiClient.post(`/attendance/${batchId}`, {
        date,
        records,
      });
      return response;
    },
    onSuccess: (_, { batchId, date }) => {
      queryClient.invalidateQueries({ queryKey: ["attendance", batchId, date] });
    },
  });
};

export const useMonthlyAttendanceQuery = (month) => {
  return useQuery({
    queryKey: ["attendance", "monthly", month],
    queryFn: async () => {
      const response = await apiClient.get("/attendance/monthly", { params: { month } });
      const payload = response?.data;
      console.log(response?.data)
      if (payload?.data) return payload.data;
      if (payload?.stats) return payload;
      return { stats: {}, records: [] };
    },
    enabled: !!month,
    staleTime: 1000 * 60 * 5,
  });
};
