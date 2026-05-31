import { useMutation, useQuery, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAssignmentsByDateAPI,
  createAssignmentAPI,
  deleteAssignmentAPI,
  saveAssignmentCompletionsAPI,
} from "@/api/assignments";
import { toast } from "@/stores/toast-store";

function invalidateAssignmentQueries(queryClient, batchId) {
  queryClient.invalidateQueries({ queryKey: ["assignments", batchId], exact: false });
  queryClient.invalidateQueries({ queryKey: ["assignments-paginated", batchId], exact: false });
}

export const useAssignmentsByDateQuery = (batchId, dueDate, batchSubjectId) => {
  return useQuery({
    queryKey: ["assignments", batchId, dueDate, batchSubjectId ?? "all"],
    queryFn: () => getAssignmentsByDateAPI(batchId, { dueDate, batchSubjectId }),
    enabled: !!batchId && !!dueDate,
  });
};

export const usePaginatedAssignmentsQuery = (batchId, batchSubjectId) => {
  return useInfiniteQuery({
    queryKey: ["assignments-paginated", batchId, batchSubjectId ?? "all"],
    queryFn: ({ pageParam = 1 }) => getAssignmentsByDateAPI(batchId, { page: pageParam, limit: 10, batchSubjectId }),
    getNextPageParam: (lastPage) => {
      if (lastPage.hasMore) {
        return lastPage.page + 1;
      }
      return undefined;
    },
    enabled: !!batchId,
  });
};

export const useCreateAssignmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAssignmentAPI,
    onSuccess: (_data, variables) => {
      toast.success("Assignment created");
      invalidateAssignmentQueries(queryClient, variables.batchId);
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to create assignment";
      toast.error(message);
    },
  });
};

export const useDeleteAssignmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAssignmentAPI,
    onSuccess: (_data, variables) => {
      toast.success("Assignment removed");
      invalidateAssignmentQueries(queryClient, variables.batchId);
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to remove assignment";
      toast.error(message);
    },
  });
};

export const useSaveAssignmentCompletionsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveAssignmentCompletionsAPI,
    onSuccess: (_data, variables) => {
      toast.success("Completions saved");
      invalidateAssignmentQueries(queryClient, variables.batchId);
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to save completions";
      toast.error(message);
    },
  });
};
