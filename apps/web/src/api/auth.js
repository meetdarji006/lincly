import { apiClient } from "@/lib/axios";

export const loginAPI = async (credentials) => {
  const response = await apiClient.post("/auth/login", credentials);
  return response.data;
};

export const registerAPI = async (userData) => {
  const response = await apiClient.post("/auth/register", userData);
  return response.data;
};

export const logoutAPI = async () => {
  const response = await apiClient.post("/auth/logout");
  return response.data;
};

export const verifyEmailAPI = async (data) => {
  const response = await apiClient.post("/auth/verify", data);
  return response.data;
};

export const resendOtpAPI = async (data) => {
  const response = await apiClient.post("/auth/resend-otp", data);
  return response.data;
};

export const verifyLoginOtpAPI = async (data) => {
  const response = await apiClient.post("/auth/login/verify-otp", data);
  return response.data;
};

export const forgotPasswordAPI = async (data) => {
  const response = await apiClient.post("/auth/forgot-password", data);
  return response.data;
};

export const verifyForgotPasswordOtpAPI = async (data) => {
  const response = await apiClient.post("/auth/forgot-password/verify-otp", data);
  return response.data;
};

export const resetPasswordAPI = async (data) => {
  const response = await apiClient.post("/auth/reset-password", data);
  return response.data;
};

export const getMeAPI = async () => {
  const response = await apiClient.get("/auth/me");
  return response.data;
};

export const changePasswordAPI = async (data) => {
  const response = await apiClient.post("/auth/change-password", data);
  return response.data;
};
