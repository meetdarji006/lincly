import { apiClient } from "@/lib/axios";

export const createTestAPI = async ({ batchId, ...data }) => {
  const response = await apiClient.post(`/tests/batches/${batchId}`, data);
  return response.data;
};

export const getBatchTestsAPI = async (batchId) => {
  const response = await apiClient.get(`/tests/batches/${batchId}`);
  return response.data;
};

export const getTestByIdAPI = async ({ batchId, testId }) => {
  const response = await apiClient.get(`/tests/batches/${batchId}/${testId}`);
  return response.data;
};

export const saveTestMarksAPI = async ({ batchId, testId, marks }) => {
  const response = await apiClient.put(`/tests/batches/${batchId}/${testId}/marks`, { marks });
  return response.data;
};

export const deleteTestAPI = async ({ batchId, testId }) => {
  const response = await apiClient.delete(`/tests/batches/${batchId}/${testId}`);
  return response.data;
};

export const getStudentTestsAPI = async (batchId, { page, limit, search, subject }) => {
  const params = { page, limit };
  if (search) params.search = search;
  if (subject) params.subject = subject;
  const response = await apiClient.get(`/tests/batches/${batchId}/student`, { params });
  const payload = response?.data;
  if (payload?.data) return payload.data;
  return payload || { tests: [], hasMore: false, page: 1, subjects: [] };
};
