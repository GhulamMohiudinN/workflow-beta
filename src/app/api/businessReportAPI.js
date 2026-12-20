import api from "./axios";
import { getLanguage } from "../../i18n";

const fail = (error, fallback) => ({
  success: false,
  status: error.response?.status,
  error: error.response?.data?.message || error.message || fallback,
});

/** Turn a Blob error body back into the server's message. */
const blobError = async (error, fallback) => {
  let message = error.message || fallback;
  if (error.response?.data instanceof Blob) {
    try {
      message = JSON.parse(await error.response.data.text())?.message || message;
    } catch {
      // keep the generic message
    }
  }
  return { success: false, error: message };
};

export const businessReportAPI = {
  /** Contract, Invoice and Money management figures for the last `days` days. */
  get: async (days) => {
    try {
      const response = await api.get("/business-reports", { params: { days } });
      return { success: true, ...response.data };
    } catch (error) {
      return fail(error, "Could not load the reports.");
    }
  },

  /** Downloads the Excel file. section "money" gives the money sheet only. */
  downloadExcel: async (days, section = "all") => {
    try {
      const response = await api.get("/business-reports/export", {
        // The file comes in the user's language, with dates on their own calendar.
        params: { days, section, lang: getLanguage(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone },
        responseType: "blob",
      });
      const disposition = response.headers?.["content-disposition"] || "";
      const name = /filename="([^"]+)"/.exec(disposition)?.[1] || "iris-monde-report.xlsx";
      const url = URL.createObjectURL(response.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return { success: true };
    } catch (error) {
      return blobError(error, "Could not download the Excel file.");
    }
  },

  setInvoiceStatus: async (invoiceId, status) => {
    try {
      const response = await api.patch(`/invoices/${invoiceId}/status`, { status });
      return { success: true, invoice: response.data.invoice };
    } catch (error) {
      return fail(error, "Could not update the invoice.");
    }
  },
};

export default businessReportAPI;
