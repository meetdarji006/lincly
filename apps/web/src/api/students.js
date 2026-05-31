import { apiClient } from "@/lib/axios";

export const createStudentAPI = async (data) => {
  const response = await apiClient.post("/students", data);
  return response.data;
};

export const getStudentsAPI = async ({ search = "", page = 1, limit = 20 } = {}) => {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  params.set("page", String(page));
  params.set("limit", String(limit));
  const response = await apiClient.get(`/students?${params.toString()}`);
  return response.data;
};

export const updateStudentAPI = async ({ studentId, ...data }) => {
  const response = await apiClient.patch(`/students/${studentId}`, data);
  return response.data;
};

export const getBatchStudentsAPI = async ({ batchId, search = "", page = 1, limit = 20 }) => {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  params.set("page", String(page));
  params.set("limit", String(limit));
  const response = await apiClient.get(`/students/batches/${batchId}?${params.toString()}`);
  return response.data;
};
