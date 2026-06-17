import axios, { isAxiosError } from "axios";
import { DEFAULT_BACKEND_API_BASE } from "@constants/envDefaults";
import { dispatchSessionExpired, getStoredAccessToken } from "../lib/authEvents";

/** Debe incluir `/api/v1` si el backend FastAPI monta los routers ahí (igual que `.env.example`). */
const backendBase = import.meta.env.VITE_BACKEND_URL?.trim() || DEFAULT_BACKEND_API_BASE;

const instance = axios.create({
  baseURL: backendBase,
  withCredentials: true,
});

instance.interceptors.request.use((config) => {
  const t = getStoredAccessToken();
  if (t) {
    config.headers.Authorization = `Bearer ${t}`;
  }
  return config;
});

instance.interceptors.response.use(
  (res) => res,
  (err) => {
    if (
      isAxiosError(err) &&
      err.response?.status === 401 &&
      typeof err.config?.url === "string" &&
      !err.config.url.includes("/auth/login")
    ) {
      dispatchSessionExpired();
    }
    return Promise.reject(err);
  },
);

export default instance;
