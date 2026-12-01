import axios from "axios";
import { router } from "expo-router";
import { clearAuthSession, getStoredToken } from "@/services/session";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://127.0.0.1:8000/api/homeease";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

const AUTH_EXEMPT_PATHS = ["/send-otp", "/verify-otp", "/logout"];
let isHandlingUnauthorized = false;

// Attach saved token to every request except OTP endpoints.
api.interceptors.request.use(async (config) => {
  const url = config.url || "";
  const isAuthExempt = AUTH_EXEMPT_PATHS.some((path) => url.includes(path));

  if (!isAuthExempt) {
    const token = await getStoredToken();

    if (token) {
      if (typeof config.headers?.set === "function") {
        config.headers.set("Authorization", `Bearer ${token}`);
      } else {
        config.headers = config.headers ?? {};
        (config.headers as Record<string, string>).Authorization =
          `Bearer ${token}`;
      }
    }
  }

  return config;
});

// Clear authentication when Laravel rejects the token on protected routes.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const url = error.config?.url || "";
    const isAuthExempt = AUTH_EXEMPT_PATHS.some((path) => url.includes(path));

    if (
      error.response?.status === 401 &&
      !isAuthExempt &&
      !isHandlingUnauthorized
    ) {
      isHandlingUnauthorized = true;
      try {
        await clearAuthSession();
        router.replace("/login");
      } finally {
        setTimeout(() => {
          isHandlingUnauthorized = false;
        }, 1000);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
