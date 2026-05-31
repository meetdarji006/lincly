import { useMutation } from "@tanstack/react-query";
import { forgotPasswordAPI, loginAPI, logoutAPI, resetPasswordAPI, verifyEmailAPI, verifyLoginOtpAPI, verifyForgotPasswordOtpAPI } from "@/api/auth";
import { useAuthStore } from "@/stores/auth-store";

/** Raw login — caller validates role before updating the store. */
export const useLoginMutation = () => {
  return useMutation({
    mutationFn: loginAPI,
  });
};

export const useLogoutMutation = () => {
  const logout = useAuthStore((s) => s.logout);

  return useMutation({
    mutationFn: logoutAPI,
    onSuccess: () => {
      logout();
    },
  });
};

export const useVerifyEmailMutation = () => {
  return useMutation({
    mutationFn: verifyEmailAPI,
  });
};

export const useVerifyLoginOtpMutation = () => {
  return useMutation({
    mutationFn: verifyLoginOtpAPI,
  });
};

export const useForgotPasswordMutation = () => {
  return useMutation({
    mutationFn: forgotPasswordAPI,
  });
};

export const useVerifyForgotPasswordOtpMutation = () => {
  return useMutation({
    mutationFn: verifyForgotPasswordOtpAPI,
  });
};

export const useResetPasswordMutation = () => {
  return useMutation({
    mutationFn: resetPasswordAPI,
  });
};
