import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createTeacherAPI, getTeachersAPI } from "@/api/teachers";
import { toast } from "@/stores/toast-store";

export const useTeachersQuery = () => {
  return useQuery({
    queryKey: ["teachers"],
    queryFn: getTeachersAPI,
    select: (data) => data.teachers || [],
  });
};

export const useCreateTeacherMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTeacherAPI,
    onSuccess: () => {
      toast.success("Teacher created successfully");
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to create teacher";
      toast.error(message);
    },
  });
};
