import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from "axios";
import { REQUEST_TIMEOUT_MS } from "./constants";

export function createHttpClient(baseURL: string): AxiosInstance {
  const client = axios.create({
    baseURL,
    timeout: REQUEST_TIMEOUT_MS,
    headers: {
      "Content-Type": "application/json",
    },
  });

  // Request interceptor – log outgoing requests in dev mode
  client.interceptors.request.use((config) => {
    if (process.env.NODE_ENV === "development") {
      console.log(`[HTTP] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
    }
    return config;
  });

  // Response interceptor – normalize errors
  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const status = error.response?.status ?? 0;
      const data = error.response?.data as Record<string, unknown> | undefined;
      const message =
        (data?.error as string) ||
        (data?.message as string) ||
        error.message ||
        "Unknown API error";

      console.error(`[HTTP ERROR] ${status}: ${message}`);
      throw new PolymarketApiError(message, status);
    }
  );

  return client;
}

export class PolymarketApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "PolymarketApiError";
  }
}

export async function get<T>(
  client: AxiosInstance,
  path: string,
  params?: Record<string, unknown>,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await client.get<T>(path, { params, ...config });
  return response.data;
}

export async function post<T>(
  client: AxiosInstance,
  path: string,
  body?: unknown,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await client.post<T>(path, body, config);
  return response.data;
}

export async function del<T>(
  client: AxiosInstance,
  path: string,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await client.delete<T>(path, config);
  return response.data;
}
