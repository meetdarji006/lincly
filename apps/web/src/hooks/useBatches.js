import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  createBatchAPI, 
  updateBatchAPI,
  getBatchesAPI, 
  getBatchByIdAPI, 
  assignStudentsAPI, 
  assignTeachersAPI,
  removeStudentFromBatchAPI,
  removeTeacherFromBatchAPI,
  createAndAssignStudentAPI,
  createAndAssignTeacherAPI,
  assignSubjectAPI,
  removeSubjectFromBatchAPI
} from "@/api/batches";
import { toast } from "@/stores/toast-store";

export const useBatchesQuery = () => {
  return useQuery({
    queryKey: ["batches"],
    queryFn: getBatchesAPI,
    select: (data) => data.batches || [],
  });
};

export const useBatchDetailQuery = (batchId) => {
  return useQuery({
    queryKey: ["batch", batchId],
    queryFn: () => getBatchByIdAPI(batchId),
    select: (data) => data.batch,
    enabled: !!batchId,
  });
};

export const useCreateBatchMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBatchAPI,
    onSuccess: () => {
      toast.success("Batch created successfully");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to create batch";
      toast.error(message);
    },
  });
};

export const useUpdateBatchMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateBatchAPI,
    onSuccess: (_, variables) => {
      toast.success("Batch updated successfully");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["batch", variables.batchId] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to update batch";
      toast.error(message);
    },
  });
};

export const useAssignStudentsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: assignStudentsAPI,
    onSuccess: (_data, variables) => {
      toast.success("Students assigned successfully");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["batch", variables.batchId] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to assign students";
      toast.error(message);
    },
  });
};

export const useAssignTeachersMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: assignTeachersAPI,
    onSuccess: (_data, variables) => {
      toast.success("Teachers assigned successfully");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["batch", variables.batchId] });
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to assign teachers";
      toast.error(message);
    },
  });
};

export const useRemoveStudentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeStudentFromBatchAPI,
    onSuccess: (_data, variables) => {
      toast.success("Student removed from batch");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["batch", variables.batchId] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to remove student";
      toast.error(message);
    },
  });
};

export const useRemoveTeacherMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeTeacherFromBatchAPI,
    onSuccess: (_data, variables) => {
      toast.success("Teacher removed from batch");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["batch", variables.batchId] });
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to remove teacher";
      toast.error(message);
    },
  });
};

export const useCreateAndAssignStudentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAndAssignStudentAPI,
    onSuccess: (_data, variables) => {
      toast.success("Student created and assigned to batch");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["batch", variables.batchId] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to create student";
      toast.error(message);
    },
  });
};

export const useCreateAndAssignTeacherMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAndAssignTeacherAPI,
    onSuccess: (_data, variables) => {
      toast.success("Teacher created and assigned to batch");
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["batch", variables.batchId] });
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to create teacher";
      toast.error(message);
    },
  });
};

export function useAssignSubjectMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ batchId, data }) => {
      const res = await apiClient.post(`/batches/${batchId}/subjects`, data);
      return res.data;
    },
    onSuccess: (_, { batchId }) => {
      queryClient.invalidateQueries({ queryKey: ["batch", batchId] });
      toast.success("Subject assigned successfully");
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || "Failed to assign subject");
    },
  });
}

export function useUpdateSubjectMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ batchId, subjectId, data }) => {
      const res = await apiClient.put(`/batches/${batchId}/subjects/${subjectId}`, data);
      return res.data;
    },
    onSuccess: (_, { batchId }) => {
      queryClient.invalidateQueries({ queryKey: ["batch", batchId] });
      toast.success("Subject updated successfully");
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || "Failed to update subject");
    },
  });
}

export const useRemoveSubjectMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeSubjectFromBatchAPI,
    onSuccess: (_data, variables) => {
      toast.success("Subject removed successfully");
      queryClient.invalidateQueries({ queryKey: ["batch", variables.batchId] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to remove subject";
      toast.error(message);
    },
  });
};
