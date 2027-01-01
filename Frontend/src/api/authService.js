import axiosClient from "./axiosClient";

const register = async (userData) => {
  const response = await axiosClient.post("/auth/register", userData);
  if (response.data) {
    localStorage.setItem("mira_token", response.data.token);
    localStorage.setItem("mira_user", JSON.stringify(response.data));
  }
  return response.data;
};

const login = async (userData) => {
  const response = await axiosClient.post("/auth/login", userData);
  if (response.data) {
    localStorage.setItem("mira_token", response.data.token);
    localStorage.setItem("mira_user", JSON.stringify(response.data));
  }
  return response.data;
};

const logout = () => {
  localStorage.removeItem("mira_token");
  localStorage.removeItem("mira_user");
};

const getProfile = async () => {
  const response = await axiosClient.get("/auth/profile");
  return response.data;
};

const updateProfile = async (userData) => {
  const response = await axiosClient.put("/auth/profile", userData);
  if (response.data) {
    localStorage.setItem("mira_user", JSON.stringify(response.data));
    if (response.data.token) {
      localStorage.setItem("mira_token", response.data.token);
    }
  }
  return response.data;
};

const authService = {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
};

export default authService;
