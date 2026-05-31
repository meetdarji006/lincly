import { apiClient } from "@/lib/axios";

export const getStudentPerformanceAPI = async (studentId) => {
  // The axios interceptor already unwraps response.data to the server JSON
  // { success, data, message } — so we return .data to get the payload
  const response = await apiClient.get(`/dashboard/student/${studentId}`);
  return response.data;
};
