import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createStudentAPI, getStudentsAPI, updateStudentAPI, getBatchStudentsAPI } from "@/api/students";
import { toast } from "@/stores/toast-store";

export const useStudentsQuery = ({ search = "", page = 1, limit = 20 } = {}) => {
  return useQuery({
    queryKey: ["students", { search, page, limit }],
    queryFn: () => getStudentsAPI({ search, page, limit }),
    select: (data) => ({
      students:   data.students   ?? [],
      total:      data.total      ?? 0,
      totalPages: data.totalPages ?? 1,
      page:       data.page       ?? page,
    }),
    placeholderData: (prev) => prev, // keep previous data while fetching next page
    staleTime: 30_000, // 30s
  });
};

export const useCreateStudentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createStudentAPI,
    onSuccess: () => {
      toast.success("Student created successfully");
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to create student";
      toast.error(message);
    },
  });
};

export const useUpdateStudentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateStudentAPI,
    onSuccess: () => {
      toast.success("Student updated successfully");
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["batch-detail"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to update student";
      toast.error(message);
    },
  });
};

export const useBatchStudentsQuery = ({ batchId, search = "", page = 1, limit = 20 }) => {
  return useQuery({
    queryKey: ["batch-students", batchId, { search, page, limit }],
    queryFn: () => getBatchStudentsAPI({ batchId, search, page, limit }),
    select: (data) => ({
      students: data.students ?? [],
      total: data.total ?? 0,
      totalPages: data.totalPages ?? 1,
      page: data.page ?? page,
    }),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
    enabled: !!batchId,
  });
};
