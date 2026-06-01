import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
    onMutate: async ({ batchId, date, records }) => {
      await queryClient.cancelQueries({ queryKey: ["attendance", batchId, date] });
      const previous = queryClient.getQueryData(["attendance", batchId, date]);
      
      queryClient.setQueryData(["attendance", batchId, date], (old) => {
        const oldArray = Array.isArray(old) ? old : Array.isArray(old?.records) ? old.records : Array.isArray(old?.data) ? old.data : [];
        const newMap = new Map(oldArray.map(r => [r.studentId, r]));
        records.forEach(r => newMap.set(r.studentId, { studentId: r.studentId, status: r.status }));
        return Array.from(newMap.values());
      });

      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["attendance", variables.batchId, variables.date], context.previous);
      }
    },
    onSettled: (_, __, { batchId, date }) => {
      queryClient.invalidateQueries({ queryKey: ["attendance", batchId, date] });
    },
  });
};
