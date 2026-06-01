import { useMutation } from "@tanstack/react-query";
import { forgotPasswordAPI, loginAPI, logoutAPI, registerAPI, resetPasswordAPI, verifyEmailAPI, verifyLoginOtpAPI, verifyForgotPasswordOtpAPI, resendOtpAPI } from "@/api/auth";
import { useAuthStore } from "@/stores/auth-store";

/** Raw login — OTP required next, caller handles navigation */
export const useLoginMutation = () => {
  return useMutation({
    mutationFn: loginAPI,
  });
};

export const useRegisterMutation = () => {
  return useMutation({
    mutationFn: registerAPI,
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

export const useResendOtpMutation = () => {
  return useMutation({
    mutationFn: resendOtpAPI,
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
