import api from "../api/axios.js";


const origin = (
  api.defaults.baseURL || "https://billings.ctrlbooks.com/api"
).replace(/\/api\/?$/, "");


export const fileUrl = (path) => {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${origin}${path}`;
};
