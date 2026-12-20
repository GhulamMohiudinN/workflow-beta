import axios from "axios";
import { getLanguage } from "../../i18n";
import { trServer } from "../../i18n/tr";

// Resolve backend URL from env variables
const backendBase =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.BACKEND_URL ||
  "http://localhost:5000";

// Create axios instance
const api = axios.create({
  baseURL: `${backendBase.replace(/\/api\/v1$/, "")}/api/v1`,
  timeout: 30000,
});

const PUBLIC_AUTH_PATHS = /^\/?(users\/(signin|signup|verify-email|resend-verification|forgot-password|reset-password|accept-invitation|refresh-token)|budget\/donor\/signup)(\/|\?|$)/;

// Never write passwords or tokens to the console, where anyone at the
// keyboard, or a screen share, can read them.
const SECRET_FIELDS = /pass(word)?|token|secret/i;
const redact = (payload) => {
  if (!payload || typeof payload !== "object" || payload instanceof FormData) return payload;
  return Object.fromEntries(
    Object.entries(payload).map(([k, v]) => [k, SECRET_FIELDS.test(k) ? "[hidden]" : v])
  );
};

// Request interceptor — attach auth token + log every outgoing request
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("token") || localStorage.getItem("accessToken");
    // Signing in, accepting an invitation or resetting a password never needs a
    // session. Sending an old one there only lets a stale login interfere.
    if (token && !PUBLIC_AUTH_PATHS.test(config.url || "")) {
      config.headers = {
        ...config.headers,
        Authorization: `Bearer ${token}`,
      };
    }

    // Allow browser/axios to set multipart boundaries for file uploads
    if (config.data instanceof FormData) {
      // Set to undefined — do NOT delete — so axios sets the correct
      // multipart/form-data boundary string automatically.
      config.headers["Content-Type"]  = undefined;
      config.headers["content-type"]  = undefined;
    } else {
      config.headers = {
        "Content-Type": "application/json",
        ...config.headers,
      };
    }

    // Tells the server which language the person reads (en or fr).
    config.headers["Accept-Language"] = getLanguage();

    // Attach a timestamp so we can compute duration in the response interceptor
    config.metadata = { startTime: Date.now() };

    const method = (config.method || "GET").toUpperCase();
    const url = `${config.baseURL}${config.url}`;
    const payload = redact(config.params || config.data || null);

    console.info("[API ▶] Request", { method, url, payload });
    return config;
  },
  (error) => {
    console.error("[API ▶ ERR] Request setup error:", error.message);
    return Promise.reject(error);
  },
);

const SESSION_KEYS = ["token", "accessToken", "refreshToken", "user", "workspace", "role"];

/** Removes the saved session from this browser. */
export const signOutLocally = () => {
  SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
};

// Response interceptor — log every response + handle token refresh on 401
api.interceptors.response.use(
  (response) => {
    const ms = Date.now() - (response.config.metadata?.startTime ?? Date.now());
    const method = (response.config.method || "GET").toUpperCase();
    const url = response.config.url;
    console.info("[API ✔] Response", {
      method,
      url,
      status: response.status,
      durationMs: ms,
      data: redact(response.data),
    });
    translateMessageIn(response.data);
    return response;
  },
  async (error) => {
    const originalRequest = error.config || {};
    const ms =
      Date.now() - (originalRequest?.metadata?.startTime ?? Date.now());
    const method = (originalRequest.method || "GET").toUpperCase();
    const url = originalRequest.url || "unknown";
    const statusCode = error.response?.status ?? "ERR";
    const details = error.response?.data || error.message;

    console.error("[API ✖] Response error", {
      method,
      url,
      status: statusCode,
      durationMs: ms,
      details,
    });

    // Only a request that carried a session can mean "your session is over".
    // A failed sign-in also answers 401 and must stay on the page with its error.
    const hadSession = Boolean(
      originalRequest.headers?.Authorization || originalRequest.headers?.authorization
    );

    if (error.response?.status === 401 && hadSession && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem("refreshToken");
      if (refreshToken) {
        try {
          const response = await api.post("/users/refresh-token", { refreshToken });
          const { token: accessToken, refreshToken: newRefreshToken } = response.data;
          if (!accessToken || !newRefreshToken) throw new Error("no session");

          localStorage.setItem("token", accessToken);
          localStorage.setItem("accessToken", accessToken);
          localStorage.setItem("refreshToken", newRefreshToken);

          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          // fall through to signing out
        }
      }

      // The account was deleted, its workspace was deleted, or the session
      // expired. Clear every trace of it — "token" included, which is the key
      // requests read first, so a stale one was never really removed before —
      // or the installed app reopens straight back into the dead session.
      console.error("[API] Session no longer valid, signing out");
      signOutLocally();
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }

    translateMessageIn(error.response?.data);
    if (!error.response && error.message) error.message = trServer(error.message);
    return Promise.reject(error);
  },
);

/** The server writes its messages in English; show them in the reader's language. */
function translateMessageIn(data) {
  if (!data || typeof data !== "object") return;
  if (typeof data.message === "string") data.message = trServer(data.message);
  if (typeof data.error === "string") data.error = trServer(data.error);
}

export default api;
