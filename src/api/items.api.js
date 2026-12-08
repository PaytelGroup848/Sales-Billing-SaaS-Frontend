import api from "./axios.js";

export const getItems = (params) =>
  api.get("/items", { params }).then((r) => r.data.data);
export const getItem = (id) => api.get(`/items/${id}`).then((r) => r.data.data);
export const createItem = (data) =>
  api.post("/items", data).then((r) => r.data.data);
export const updateItem = (id, data) =>
  api.put(`/items/${id}`, data).then((r) => r.data.data);
export const deleteItem = (id) =>
  api.delete(`/items/${id}`).then((r) => r.data.data);
export const getItemHistory = (id) =>
  api.get(`/items/${id}/history`).then((r) => r.data.data);

export const searchHsn = async (q) => {
  const res = await api.get("/hsn/search", { params: { q } });
  return res.data.data;
};
