import { useQuery } from "@tanstack/react-query";
import { getStudentPerformanceAPI } from "@/api/studentPerformance";

export const useStudentPerformanceQuery = (studentId) => {
  return useQuery({
    queryKey: ["student-performance", studentId],
    queryFn: () => getStudentPerformanceAPI(studentId),
    enabled: Boolean(studentId),
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};
