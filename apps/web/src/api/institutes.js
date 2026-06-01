import { apiClient } from "@/lib/axios";

export const createInstituteAPI = async (data) => {
  const response = await apiClient.post("/institutes", data);
  return response.data;
};

export const getMyInstituteAPI = async () => {
  const response = await apiClient.get("/institutes/me");
  return response.data;
};

export const getInstituteByInviteAPI = async (code) => {
  const response = await apiClient.get(`/institutes/invite/${code}`);
  return response.data;
};

export const joinInstituteByInviteAPI = async ({ code, payload }) => {
  const response = await apiClient.post(`/institutes/invite/${code}/join`, payload);
  return response.data;
};

export const generateInviteLinkAPI = async () => {
  const response = await apiClient.post("/institutes/invite/generate");
  return response.data;
};

export const deleteInviteLinkAPI = async () => {
  const response = await apiClient.delete("/institutes/invite");
  return response.data;
};
