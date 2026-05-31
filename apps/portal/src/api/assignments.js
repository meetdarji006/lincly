import { apiClient } from "@/lib/axios";

export const getAssignmentsByDateAPI = async (batchId, { page, limit, batchSubjectId }) => {
  const params = {
    ...(batchSubjectId ? { batchSubjectId } : {}),
    ...(page ? { page } : {}),
    ...(limit ? { limit } : {}),
  };
  const response = await apiClient.get(`/assignments/batches/${batchId}`, { params });
  return response.data?.data || response.data;
};

export const createAssignmentAPI = async ({ batchId, ...body }) => {
  const response = await apiClient.post(`/assignments/batches/${batchId}`, body);
  return response.data;
};

export const deleteAssignmentAPI = async ({ batchId, assignmentId }) => {
  const response = await apiClient.delete(`/assignments/batches/${batchId}/${assignmentId}`);
  return response.data;
};

export const saveAssignmentCompletionsAPI = async ({ batchId, assignmentId, records }) => {
  const response = await apiClient.put(`/assignments/batches/${batchId}/${assignmentId}/completions`, {
    records,
  });
  return response.data;
};
