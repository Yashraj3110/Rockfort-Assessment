
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

export const API_BASE_URL = "http://127.0.0.1:8000/api/homeease";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Attach saved token to every request.
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("homeease_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Clear authentication when Laravel rejects the token.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.multiRemove([
        "homeease_token",
        "homeease_customer",
      ]);

      router.replace("/login");
    }

    return Promise.reject(error);
  }
);

export default api;
