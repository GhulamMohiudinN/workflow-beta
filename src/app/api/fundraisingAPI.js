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

export const fundraisingAPI = {
  listDonors: () => unwrap(api.get("/fundraising/donors")),
  createDonor: (payload) => unwrap(api.post("/fundraising/donors", payload)),
  updateDonor: (id, payload) => unwrap(api.patch(`/fundraising/donors/${id}`, payload)),
  removeDonor: (id) => unwrap(api.delete(`/fundraising/donors/${id}`)),

  listNeeds: () => unwrap(api.get("/fundraising/needs")),
  createNeed: (payload) => unwrap(api.post("/fundraising/needs", payload)),
  updateNeed: (id, payload) => unwrap(api.patch(`/fundraising/needs/${id}`, payload)),
  removeNeed: (id) => unwrap(api.delete(`/fundraising/needs/${id}`)),
  matches: (id) => unwrap(api.get(`/fundraising/needs/${id}/matches`)),
};
