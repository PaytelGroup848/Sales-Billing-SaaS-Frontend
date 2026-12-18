import api from "./axios.js";

export const getBills = (params) =>
  api.get("/bills", { params }).then((r) => r.data.data);
export const getBillStats = () =>
  api.get("/bills/stats").then((r) => r.data.data);
export const getBill = (id) => api.get(`/bills/${id}`).then((r) => r.data.data);
export const createBill = (data) =>
  api.post("/bills", data).then((r) => r.data.data);
export const updateBill = (id, data) =>
  api.put(`/bills/${id}`, data).then((r) => r.data.data);
export const updateBillRemark = (id, data) =>
  api.patch(`/bills/${id}/remark`, data).then((r) => r.data.data);
export const deleteBill = (id) =>
  api.delete(`/bills/${id}`).then((r) => r.data.data);
export const submitBill = (id) =>
  api.post(`/bills/${id}/submit`).then((r) => r.data.data);
export const approveBill = (id, data) =>
  api.post(`/bills/${id}/approve`, data).then((r) => r.data.data);
export const markBillAsPaid = (id) =>
  api.post(`/bills/${id}/mark-paid`).then((r) => r.data.data);
export const sendForCorrection = (id, data) =>
  api.post(`/bills/${id}/send-for-correction`, data).then((r) => r.data.data);
export const sendBillEmail = (id) =>
  api.post(`/bills/${id}/send-email`).then((r) => r.data.data);

export const exportBillsExcel = (params) => {
  return api.get("/bills/export/excel", {
    params,
    responseType: "blob",
  });
};
