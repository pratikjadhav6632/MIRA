import axiosClient from "./axiosClient";

const getDashboardOverview = async () => {
  const response = await axiosClient.get("/dashboard/overview");
  return response.data;
};

const dashboardService = {
  getDashboardOverview,
};

export default dashboardService;
