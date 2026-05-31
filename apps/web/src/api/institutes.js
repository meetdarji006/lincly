import { apiClient } from "@/lib/axios";

export const createInstituteAPI = async (data) => {
  const response = await apiClient.post("/institutes", data);
  return response.data;
};
