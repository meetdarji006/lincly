import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios";

export const useStudentsQuery = ({ search = "", page = 1, limit = 20 } = {}) => {
  return useQuery({
    queryKey: ["students", { search, page, limit }],
    queryFn: async () => {
      const response = await apiClient.get("/students", {
        params: { search, page, limit },
      });
      return response; // apiClient already unwraps response.data
    },
    select: (data) => ({
      students:   data?.data?.students   ?? [],
      total:      data?.data?.total      ?? 0,
      totalPages: data?.data?.totalPages ?? 1,
      page:       data?.data?.page       ?? page,
    }),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
};
