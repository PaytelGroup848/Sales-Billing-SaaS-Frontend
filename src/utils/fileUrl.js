import api from "../api/axios.js";

// axios baseURL is like "http://localhost:9000/api" — strip "/api" to get origin.
const origin = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");

// Resolve a stored asset path (e.g. "/uploads/company/logo.png") to a full URL.
export const fileUrl = (path) => {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${origin}${path}`;
};
