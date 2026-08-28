import axiosClient from "./axiosClient";

const API_URL = "/reflections";

const getReflections = async () => {
  const response = await axiosClient.get(API_URL);
  return response.data;
};

const generateReflection = async () => {
  const response = await axiosClient.post(`${API_URL}/generate`);
  return response.data;
};

const reflectionService = {
  getReflections,
  generateReflection,
};

export default reflectionService;
