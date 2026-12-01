
import axios from "axios";

export const API_BASE_URL =
  "http://192.168.137.1:8000/api/homeease";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

export default api;
