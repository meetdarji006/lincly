import { useMutation } from "@tanstack/react-query";
import { createInstituteAPI } from "@/api/institutes";
import { useAuthStore } from "@/stores/auth-store";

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
