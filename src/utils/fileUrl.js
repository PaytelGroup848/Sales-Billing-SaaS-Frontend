import api from "../api/axios.js";


const origin = (api.defaults.baseURL || "http://localhost:9000/api").replace(
  /\/api\/?$/,
  "",
);


export const fileUrl = (path) => {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${origin}${path}`;
};
