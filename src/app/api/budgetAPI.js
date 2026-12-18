import api from "./axios";

const unwrap = async (promise) => {
  try {
    const response = await promise;
    return { success: true, ...response.data };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || "Something went wrong",
      status: error.response?.status,
    };
  }
};

// Multipart when files are attached; the browser sets the boundary.
const withFiles = (fields, files = []) => {
  const form = new FormData();
  Object.entries(fields || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    form.append(key, Array.isArray(value) ? JSON.stringify(value) : value);
  });
  files.forEach((file) => form.append("documents", file));
  return form;
};
const multipart = { headers: { "Content-Type": undefined } };

export const budgetAPI = {
  // Donor (public sign-up, then their own area)
  donorSignup: (payload) => unwrap(api.post("/budget/donor/signup", payload)),
  donorMe: () => unwrap(api.get("/budget/donor/me")),
  donorUpdate: (payload) => unwrap(api.patch("/budget/donor/me", payload)),
  donorKyc: (files) => unwrap(api.post("/budget/donor/kyc", withFiles({}, files), multipart)),
  donorKycDocument: (docId) => unwrap(api.get(`/budget/donor/kyc/documents/${docId}`)),
  donorRequests: () => unwrap(api.get("/budget/donor/requests")),
  donorReply: (id, payload) => unwrap(api.post(`/budget/donor/requests/${id}/reply`, payload)),
  donorRequestDocument: (id, docId) => unwrap(api.get(`/budget/donor/requests/${id}/documents/${docId}`)),

  // Company (its responsible admin)
  companyVerification: () => unwrap(api.get("/budget/company/verification")),
  companyKyc: (files) => unwrap(api.post("/budget/company/verification", withFiles({}, files), multipart)),
  companyKycDocument: (docId) => unwrap(api.get(`/budget/company/verification/documents/${docId}`)),
  companyMatches: (criteria) => unwrap(api.post("/budget/company/matches", criteria)),
  companyRequests: () => unwrap(api.get("/budget/company/requests")),
  createRequest: (fields, files) => unwrap(api.post("/budget/company/requests", withFiles(fields, files), multipart)),
  companyRequestDocument: (id, docId) => unwrap(api.get(`/budget/company/requests/${id}/documents/${docId}`)),

  // Platform admin
  adminOverview: () => unwrap(api.get("/budget/admin/overview")),
  adminRequests: (status) => unwrap(api.get("/budget/admin/requests", { params: status ? { status } : {} })),
  adminMatches: (id) => unwrap(api.get(`/budget/admin/requests/${id}/matches`)),
  adminDecideRequest: (id, payload) => unwrap(api.post(`/budget/admin/requests/${id}/decision`, payload)),
  adminDecideReply: (id, donorId, index, payload) =>
    unwrap(api.post(`/budget/admin/requests/${id}/replies/${donorId}/${index}`, payload)),
  adminDonors: () => unwrap(api.get("/budget/admin/donors")),
  adminInviteDonor: (payload) => unwrap(api.post("/budget/admin/donors/invite", payload)),
  adminResendDonorInvite: (id) => unwrap(api.post(`/budget/admin/donors/${id}/resend-invitation`)),
  adminDonorKyc: (id, payload) => unwrap(api.post(`/budget/admin/donors/${id}/kyc`, payload)),
  adminDonorSuspend: (id, suspended) => unwrap(api.post(`/budget/admin/donors/${id}/suspend`, { suspended })),
  adminCompanies: () => unwrap(api.get("/budget/admin/companies")),
  adminCompanyKyc: (workspaceId, payload) => unwrap(api.post(`/budget/admin/companies/${workspaceId}/kyc`, payload)),
  adminDocument: (kind, id, docId) => unwrap(api.get(`/budget/admin/documents/${kind}/${id}/${docId}`)),
  adminSettings: () => unwrap(api.get("/budget/admin/settings")),
  adminUpdateSettings: (payload) => unwrap(api.patch("/budget/admin/settings", payload)),
};
