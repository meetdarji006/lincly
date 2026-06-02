import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createTeacherAPI, getTeachersAPI } from "@/api/teachers";
import { toast } from "@/stores/toast-store";
import { apiClient } from "@/lib/axios";

export const useTeachersQuery = () => {
  return useQuery({
    queryKey: ["teachers"],
    queryFn: getTeachersAPI,
    select: (data) => data.teachers || [],
  });
};

export function useCreateTeacherMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data) => {
      const res = await apiClient.post("/teachers", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      toast.success("Teacher created successfully");
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || "Failed to create teacher");
    },
  });
}

export function useUpdateTeacherMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ teacherId, data }) => {
      const res = await apiClient.put(`/teachers/${teacherId}`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      toast.success("Teacher updated successfully");
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || "Failed to update teacher");
    },
  });
}

export function useDeleteTeacherMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (teacherId) => {
      const res = await apiClient.delete(`/teachers/${teacherId}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      toast.success("Teacher deleted successfully");
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || "Failed to delete teacher");
    },
  });
}
