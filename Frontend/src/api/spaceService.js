import axiosClient from "./axiosClient";

const getSpaces = async () => {
  const response = await axiosClient.get("/spaces");
  return response.data;
};

const createSpace = async (spaceData) => {
  const response = await axiosClient.post("/spaces", spaceData);
  return response.data;
};

const spaceService = {
  getSpaces,
  createSpace,
};

export default spaceService;
