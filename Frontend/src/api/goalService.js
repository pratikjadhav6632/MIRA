import axiosClient from "./axiosClient";

const getGoals = async (spaceId = "") => {
  const response = await axiosClient.get(`/goals${spaceId ? `?spaceId=${spaceId}` : ""}`);
  return response.data;
};

const createGoal = async (goalData) => {
  const response = await axiosClient.post("/goals", goalData);
  return response.data;
};

const goalService = {
  getGoals,
  createGoal,
};

export default goalService;
