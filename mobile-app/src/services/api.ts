import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { router } from "expo-router";
import { clearAuthSession, getStoredToken } from "@/services/session";

export const DEFAULT_API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "http://127.0.0.1:8000/api/homeease"
).replace(/\/+$/, "");

export const API_BASE_URL = DEFAULT_API_BASE_URL;
const API_URL_STORAGE_KEY = "homeease_api_url";

let cachedApiBaseUrl: string | null = null;
let loadPromise: Promise<string> | null = null;

/**
 * Normalizes a user-entered IP or URL into a full HomeEase API base URL.
 */
export function normalizeApiUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) {
    throw new Error("Please enter a server IP or URL.");
  }

  const hasProtocol = /^https?:\/\//i.test(trimmed);
  const withProtocol = hasProtocol ? trimmed : `http://${trimmed}`;

  const match = withProtocol.match(/^(https?:\/\/)([^/?#]+)([^?#]*)$/i);
  if (!match) {
    throw new Error(
      "Invalid URL. Enter an IP (e.g. 192.168.29.213) or full URL (e.g. http://192.168.29.213:8000/api/homeease).",
    );
  }

  const [, protocol, hostPart, pathPart] = match;
  if (!hostPart || /\s/.test(hostPart)) {
    throw new Error("Invalid server address.");
  }

  // Default to Laravel's port 8000 when a bare IP or hostname is entered.
  const hostWithPort =
    !hasProtocol && !/:\d+$/.test(hostPart) ? `${hostPart}:8000` : hostPart;

  const cleanPath = pathPart.replace(/\/+$/, "");
  const finalPath =
    !cleanPath || cleanPath === "/api" ? "/api/homeease" : cleanPath;

  return `${protocol.toLowerCase()}${hostWithPort}${finalPath}`;
}

export async function getApiBaseUrl(): Promise<string> {
  if (cachedApiBaseUrl) {
    return cachedApiBaseUrl;
  }

  if (!loadPromise) {
    loadPromise = AsyncStorage.getItem(API_URL_STORAGE_KEY)
      .then((stored) => {
        cachedApiBaseUrl = stored?.trim() || DEFAULT_API_BASE_URL;
        api.defaults.baseURL = cachedApiBaseUrl;
        return cachedApiBaseUrl;
      })
      .catch(() => {
        cachedApiBaseUrl = DEFAULT_API_BASE_URL;
        return cachedApiBaseUrl;
      })
      .finally(() => {
        loadPromise = null;
      });
  }

  return loadPromise;
}

export async function setApiBaseUrl(rawUrl: string): Promise<string> {
  const normalized = normalizeApiUrl(rawUrl);
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, normalized);
  cachedApiBaseUrl = normalized;
  api.defaults.baseURL = normalized;
  return normalized;
}

export async function resetApiBaseUrl(): Promise<string> {
  await AsyncStorage.removeItem(API_URL_STORAGE_KEY);
  cachedApiBaseUrl = DEFAULT_API_BASE_URL;
  api.defaults.baseURL = DEFAULT_API_BASE_URL;
  return DEFAULT_API_BASE_URL;
}

const api = axios.create({
  baseURL: DEFAULT_API_BASE_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

const AUTH_EXEMPT_PATHS = ["/send-otp", "/verify-otp", "/logout"];
let isHandlingUnauthorized = false;

// Apply active server URL and attach saved token to every request except OTP endpoints.
api.interceptors.request.use(async (config) => {
  config.baseURL = await getApiBaseUrl();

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
