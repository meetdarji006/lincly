import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createTestAPI,
  getBatchTestsAPI,
  getTestByIdAPI,
  saveTestMarksAPI,
  deleteTestAPI,
} from "@/api/tests";
import { toast } from "@/stores/toast-store";

export const useBatchTestsQuery = (batchId) => {
  return useQuery({
    queryKey: ["tests", "batch", batchId],
    queryFn: () => getBatchTestsAPI(batchId),
    select: (data) => data.tests || [],
    enabled: !!batchId,
  });
};

export const useTestDetailQuery = (batchId, testId) => {
  return useQuery({
    queryKey: ["test", batchId, testId],
    queryFn: () => getTestByIdAPI({ batchId, testId }),
    select: (data) => data, // Returns { test, marks }
    enabled: !!batchId && !!testId,
  });
};

export const useCreateTestMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTestAPI,
    onSuccess: (_data, variables) => {
      toast.success("Test created successfully");
      queryClient.invalidateQueries({ queryKey: ["tests", "batch", variables.batchId] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to create test";
      toast.error(message);
    },
  });
};

export const useSaveTestMarksMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveTestMarksAPI,
    onSuccess: (_data, variables) => {
      toast.success("Marks saved successfully");
      queryClient.invalidateQueries({ queryKey: ["test", variables.batchId, variables.testId] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to save marks";
      toast.error(message);
    },
  });
};

export const useDeleteTestMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTestAPI,
    onSuccess: (_data, variables) => {
      toast.success("Test deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["tests", "batch", variables.batchId] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to delete test";
      toast.error(message);
    },
  });
};
