import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createInstituteAPI, getInstituteByInviteAPI, joinInstituteByInviteAPI, getMyInstituteAPI, generateInviteLinkAPI, deleteInviteLinkAPI } from "@/api/institutes";
import { useAuthStore } from "@/stores/auth-store";

export const useMyInstituteQuery = () => {
  const { user } = useAuthStore();
  return useQuery({
    queryKey: ["institute", "me"],
    queryFn: getMyInstituteAPI,
    enabled: !!user?.instituteId,
    select: (data) => data.data?.institute || data.institute,
  });
};

export const useCreateInstituteMutation = () => {
  const updateUser = useAuthStore((s) => s.updateUser);

  return useMutation({
    mutationFn: createInstituteAPI,
    onSuccess: (data) => {
      const instituteId = data.institute?.id || data.data?.institute?.id;
      const user = data.user || data.data?.user;
      if (user) {
        updateUser(user);
      } else if (instituteId) {
        updateUser({ instituteId });
      }
    },
  });
};

export const useInstituteByInviteQuery = (code) => {
  return useQuery({
    queryKey: ["invite", code],
    queryFn: () => getInstituteByInviteAPI(code),
    enabled: !!code,
    retry: false,
  });
};

export const useJoinInstituteMutation = () => {
  return useMutation({
    mutationFn: joinInstituteByInviteAPI,
  });
};

export const useGenerateInviteLinkMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: generateInviteLinkAPI,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["institute", "me"] });
    },
  });
};

export const useDeleteInviteLinkMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteInviteLinkAPI,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["institute", "me"] });
    },
  });
};
