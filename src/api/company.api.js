import api from "./axios.js";

// Default company (used by invoice forms for tax state + previews).
export const getCompany = () => api.get("/company").then((r) => r.data.data);

// Companies (multiple, one marked default)
export const getCompanies = () =>
  api.get("/company/companies").then((r) => r.data.data);
export const createCompany = (data) =>
  api.post("/company/companies", data).then((r) => r.data.data);
export const updateCompany = (id, data) =>
  api.put(`/company/companies/${id}`, data).then((r) => r.data.data);
export const deleteCompany = (id) =>
  api.delete(`/company/companies/${id}`).then((r) => r.data.data);

export const uploadCompanyAsset = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post("/company/upload", formData).then((r) => r.data.data);
};

// Bank accounts (scoped per company)
export const getBanks = (companyId) =>
  api.get("/company/banks", { params: { companyId } }).then((r) => r.data.data);
export const createBank = (companyId, data) =>
  api.post("/company/banks", { ...data, companyId }).then((r) => r.data.data);
export const updateBank = (id, data) =>
  api.put(`/company/banks/${id}`, data).then((r) => r.data.data);
export const deleteBank = (id) =>
  api.delete(`/company/banks/${id}`).then((r) => r.data.data);
