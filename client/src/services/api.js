import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to protected requests.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("stockwise_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Handle expired or invalid authentication.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("stockwise_token");
      localStorage.removeItem("stockwise_user");
    }

    return Promise.reject(error);
  }
);

export default api;