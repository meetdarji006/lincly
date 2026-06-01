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

export const getPendingStudentsAPI = async (batchId) => {
  const url = batchId ? `/students/pending?batchId=${batchId}` : "/students/pending";
  const response = await apiClient.get(url);
  return response.data;
};

export const approveStudentAPI = async (studentId) => {
  const response = await apiClient.post(`/students/${studentId}/approve`);
  return response.data;
};

export const rejectStudentAPI = async (studentId) => {
  const response = await apiClient.post(`/students/${studentId}/reject`);
  return response.data;
};

export const deleteStudentAPI = async (studentId) => {
  const response = await apiClient.delete(`/students/${studentId}`);
  return response.data;
};
