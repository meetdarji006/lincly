import { apiClient } from "@/lib/axios";

export const getBatchesAPI = async () => {
  const response = await apiClient.get("/batches");
  return response.data;
};

export const getBatchByIdAPI = async (batchId) => {
  const response = await apiClient.get(`/batches/${batchId}`);
  return response.data;
};
