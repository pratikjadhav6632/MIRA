import axios from "axios";

// Create an Axios instance
const axiosClient = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Intercept request to inject JWT token
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("mira_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Optional: Intercept response to handle 401 Unauthorized globally
axiosClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      // e.g., clear localStorage and force redirect to login
      localStorage.removeItem("mira_token");
      localStorage.removeItem("mira_user");
      // window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
