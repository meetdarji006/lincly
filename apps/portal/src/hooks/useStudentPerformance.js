import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios";

export const useStudentPerformanceQuery = (studentId) => {
  return useQuery({
    queryKey: ["student-performance", studentId],
    queryFn: async () => {
      if (!studentId) return null;
      const response = await apiClient.get(`/dashboard/student/${studentId}`);
      return response?.data; // apiClient already unwraps response.data
    },
    enabled: Boolean(studentId),
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};
