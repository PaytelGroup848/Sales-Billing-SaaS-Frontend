import api from "./axios.js";

export const login = (data) => api.post("/auth/login", data).then((r) => r.data.data);
export const signup = (data) => api.post("/auth/signup", data).then((r) => r.data.data);
export const forgotPassword = (email) =>
  api.post("/auth/forgot-password", { email }).then((r) => r.data);
export const resetPassword = (token, password) =>
  api.post(`/auth/reset-password/${token}`, { password }).then((r) => r.data);
export const getMe = () => api.post("/auth/me").then((r) => r.data.data);
