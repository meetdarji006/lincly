import { apiClient } from "@/lib/axios";

export const getMaterialsAPI = async (batchId) => {
  const response = await apiClient.get(`/materials/batches/${batchId}`);
  return response.data;
};

export const uploadMaterialAPI = async ({ batchId, formData }) => {
  const response = await apiClient.post(`/materials/batches/${batchId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const deleteMaterialAPI = async ({ batchId, materialId }) => {
  const response = await apiClient.delete(`/materials/batches/${batchId}/${materialId}`);
  return response.data;
};
