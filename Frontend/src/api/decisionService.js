import axiosClient from "./axiosClient";

const getDecisions = async (spaceId = "") => {
  const response = await axiosClient.get(`/decisions${spaceId ? `?spaceId=${spaceId}` : ""}`);
  return response.data;
};

const createDecision = async (decisionData) => {
  const response = await axiosClient.post("/decisions", decisionData);
  return response.data;
};

const decisionService = {
  getDecisions,
  createDecision,
};

export default decisionService;
