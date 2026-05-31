import { apiClient } from "@/lib/axios";

export const createTeacherAPI = async (data) => {
  const response = await apiClient.post("/teachers", data);
  return response.data;
};

export const getTeachersAPI = async () => {
  const response = await apiClient.get("/teachers");
  return response.data;
};
