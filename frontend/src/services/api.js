import axios from "axios";

export const TOKEN_KEY = "sp_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 60000,
});

// Send the login token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says "not logged in" while we thought we were, log out cleanly
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event("sp:logout"));
    }
    return Promise.reject(err);
  }
);

export const errMsg = (err, fallback = "Something went wrong.") =>
  err?.response?.data?.message ||
  (err?.code === "ERR_NETWORK" ? "Can't reach the backend. Is it running on port 5000?" : fallback);

export default api;
