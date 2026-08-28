import axiosClient from "./axiosClient";

const API_URL = "/memories";

const saveMemory = async (memoryData) => {
  const response = await axiosClient.post(API_URL, memoryData);
  return response.data;
};

const searchMemories = async (queryData) => {
  const response = await axiosClient.post(`${API_URL}/search`, queryData);
  return response.data; // { results: [...] }
};

const toggleMemory = async () => {
  const response = await axiosClient.put(`${API_URL}/toggle`);
  return response.data;
};

// Save a voice memory
const uploadVoiceMemory = async (audioBlob, token) => {
  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "multipart/form-data",
    },
  };

  const formData = new FormData();
  formData.append("audio", audioBlob, "voice_journal.webm");

  const response = await axiosClient.post(`${API_URL}/voice`, formData, config);
  return response.data;
};

const memoryService = {
  saveMemory,
  searchMemories,
  toggleMemory,
  uploadVoiceMemory
};

export default memoryService;
