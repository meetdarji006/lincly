import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { createStudentAPI, getStudentsAPI, updateStudentAPI, getBatchStudentsAPI, getPendingStudentsAPI, approveStudentAPI, rejectStudentAPI, deleteStudentAPI } from "@/api/students";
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
    placeholderData: keepPreviousData,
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
      queryClient.invalidateQueries({ queryKey: ["batch-students"] });
      queryClient.invalidateQueries({ queryKey: ["batch-detail"] });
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
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    enabled: !!batchId,
  });
};

export const usePendingStudentsQuery = (batchId) => {
  return useQuery({
    queryKey: ["pending-students", batchId],
    queryFn: () => getPendingStudentsAPI(batchId),
    select: (data) => data.students ?? [],
    staleTime: 30_000,        // pending list changes only when a student joins (rare)
    refetchOnWindowFocus: false,
  });
};

export const useApproveStudentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: approveStudentAPI,
    onSuccess: () => {
      toast.success("Student approved successfully");
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["pending-students"] });
      // Approved students are now active batch members — refresh batch views too
      queryClient.invalidateQueries({ queryKey: ["batch-students"] });
      queryClient.invalidateQueries({ queryKey: ["batch-detail"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || "Failed to approve student");
    },
  });
};

export const useRejectStudentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rejectStudentAPI,
    onSuccess: () => {
      toast.success("Student request rejected");
      queryClient.invalidateQueries({ queryKey: ["pending-students"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || "Failed to reject student");
    },
  });
};

export const useDeleteStudentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteStudentAPI,
    onSuccess: () => {
      toast.success("Student deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["batch-students"] });
      queryClient.invalidateQueries({ queryKey: ["batch-detail"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || "Failed to delete student");
    },
  });
};
