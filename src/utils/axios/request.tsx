import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";

export const API_BASE_URL =
  (import.meta.env?.VITE_API_BASE_URL || "").trim() || "http://localhost:3002";
export const NORMALIZED_BASE_URL = API_BASE_URL.endsWith("/")
  ? API_BASE_URL
  : `${API_BASE_URL}/`;

// Access token kept in memory only; primary auth uses secure HttpOnly cookies
let accessToken: string | null = null;
// Clean up any legacy token in localStorage to enforce cookie security
try {
  localStorage.removeItem("token");
} catch {
  // Ignore in case of restricted storage
}
type RefreshSubscriber = {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
};

const AUTH_SKIP_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh-token",
  "/auth/verify-otp",
  "/auth/forgot-password",
  "/auth/verify-forgot-password-otp",
  "/auth/reset-password",
];

const PUBLIC_AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/verify-otp",
  "/auth/google/callback",
];

let isRefreshing = false;
let refreshSubscribers: RefreshSubscriber[] = [];

const subscribeTokenRefresh = (subscriber: RefreshSubscriber) => {
  refreshSubscribers.push(subscriber);
};

const onTokenRefreshed = (newToken: string) => {
  refreshSubscribers.forEach(({ resolve }) => resolve(newToken));
  refreshSubscribers = [];
};

const onTokenRefreshFailed = (err: unknown) => {
  refreshSubscribers.forEach(({ reject }) => reject(err));
  refreshSubscribers = [];
};

const axiosInstance = axios.create({
  baseURL: NORMALIZED_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 25000,
  withCredentials: true,
});

axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    const requestUrl = originalRequest?.url || "";
    const shouldSkipRefresh = AUTH_SKIP_REFRESH_PATHS.some((path) =>
      requestUrl.includes(path),
    );

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh({
            resolve: (newToken: string) => {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              resolve(axiosInstance(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const response = await axios.post(
          `${NORMALIZED_BASE_URL}auth/refresh-token`,
          {},
          { withCredentials: true },
        );

        const newAccessToken = response.data.accessToken;
        accessToken = newAccessToken;
        isRefreshing = false;
        onTokenRefreshed(newAccessToken);

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        onTokenRefreshFailed(refreshError);
        accessToken = null;
        try {
          localStorage.removeItem("token");
        } catch {
          // Ignore
        }
        const currentPath = window.location.pathname;
        if (!PUBLIC_AUTH_ROUTES.some((route) => currentPath.startsWith(route))) {
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export const setAccessToken = (token: string) => {
  accessToken = token;
  try {
    localStorage.removeItem("token");
  } catch {
    // Ignore
  }
};

export const clearAccessToken = () => {
  accessToken = null;
  try {
    localStorage.removeItem("token");
  } catch {
    // Ignore
  }
};

export const getAccessToken = () => accessToken;

export const get = async <T = any,>(
  path: string,
  config?: AxiosRequestConfig,
): Promise<T> => {
  const response = await axiosInstance.get<T>(path, config);
  return response.data;
};

export const post = async <T = any,>(
  path: string,
  data: any,
  config?: AxiosRequestConfig,
): Promise<T> => {
  const response = await axiosInstance.post<T>(path, data, config);
  return response.data;
};

export const postForm = async <T = any,>(
  path: string,
  formData: FormData,
  config?: AxiosRequestConfig,
): Promise<T> => {
  const response = await axiosInstance.post<T>(path, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    ...config,
  });
  return response.data;
};

export const del = async <T = any,>(path: string): Promise<T> => {
  const response = await axiosInstance.delete<T>(path);
  return response.data;
};

export const edit = async <T = any,>(path: string, data: any): Promise<T> => {
  const response = await axiosInstance.patch<T>(path, data);
  return response.data;
};

export const put = async <T = any,>(path: string, data?: any): Promise<T> => {
  const response = await axiosInstance.put<T>(path, data);
  return response.data;
};

// Alias for edit (PATCH method)
export const patch = edit;

export const editForm = async <T = any,>(
  path: string,
  formData: FormData,
): Promise<T> => {
  const response = await axiosInstance.patch<T>(path, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export default axiosInstance;
