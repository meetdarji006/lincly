import { apiClient } from "@/lib/axios";

export const createBatchAPI = async (data) => {
  const response = await apiClient.post("/batches", data);
  return response.data;
};

export const updateBatchAPI = async ({ batchId, ...data }) => {
  const response = await apiClient.patch(`/batches/${batchId}`, data);
  return response.data;
};

export const getBatchesAPI = async () => {
  const response = await apiClient.get("/batches");
  return response.data;
};

export const getBatchByIdAPI = async (batchId) => {
  const response = await apiClient.get(`/batches/${batchId}`);
  return response.data;
};

export const assignStudentsAPI = async ({ batchId, userIds }) => {
  const response = await apiClient.post(`/batches/${batchId}/students`, { userIds });
  return response.data;
};

export const assignTeachersAPI = async ({ batchId, userIds }) => {
  const response = await apiClient.post(`/batches/${batchId}/teachers`, { userIds });
  return response.data;
};

export const removeStudentFromBatchAPI = async ({ batchId, studentId }) => {
  const response = await apiClient.delete(`/batches/${batchId}/students/${studentId}`);
  return response.data;
};

export const removeTeacherFromBatchAPI = async ({ batchId, teacherId }) => {
  const response = await apiClient.delete(`/batches/${batchId}/teachers/${teacherId}`);
  return response.data;
};

export const createAndAssignStudentAPI = async ({ batchId, ...data }) => {
  const response = await apiClient.post(`/batches/${batchId}/students/create`, data);
  return response.data;
};

export const createAndAssignTeacherAPI = async ({ batchId, ...data }) => {
  const response = await apiClient.post(`/batches/${batchId}/teachers/create`, data);
  return response.data;
};

export const assignSubjectAPI = async ({ batchId, data }) => {
  const response = await apiClient.post(`/batches/${batchId}/subjects`, data);
  return response.data;
};

export const updateSubjectAPI = async ({ batchId, subjectId, data }) => {
  const response = await apiClient.put(`/batches/${batchId}/subjects/${subjectId}`, data);
  return response.data;
};

export const removeSubjectFromBatchAPI = async ({ batchId, subjectId }) => {
  const response = await apiClient.delete(`/batches/${batchId}/subjects/${subjectId}`);
  return response.data;
};
