import api from "./axios";

export const platformAPI = {
  // Every client company, newest first, each with the state of its administrator.
  listCompanies: async () => {
    const response = await api.get("/platform/companies");
    return response.data?.companies || [];
  },

  // Creates the company and emails its administrator an invitation. The account
  // is not usable until they follow that link and set their own password.
  // Succeeds even if the email could not be sent — check `invitationSent`.
  createCompany: async (payload) => {
    const response = await api.post("/platform/companies", payload);
    return response.data;
  },

  // Corrects the company name, or its administrator's name or email. A new
  // email gets a fresh invitation — check `emailChanged` and `invitationSent`.
  updateCompany: async (companyId, payload) => {
    const response = await api.patch(`/platform/companies/${companyId}`, payload);
    return response.data;
  },

  // Deletes the company and everything in it. Cannot be undone.
  deleteCompany: async (companyId) => {
    const response = await api.delete(`/platform/companies/${companyId}`);
    return response.data;
  },

  // Issues a fresh invitation. Covers both a send that failed and an
  // invitation that expired before it was used.
  resendInvitation: async (companyId) => {
    const response = await api.post(`/platform/companies/${companyId}/resend-invitation`);
    return response.data;
  },
};

export default platformAPI;
