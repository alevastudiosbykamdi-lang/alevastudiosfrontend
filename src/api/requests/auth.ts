import { apiClient } from "@/lib/api-client";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  const result = await apiClient<ApiResponse<T>>(endpoint, options);
  if (!result.success) {
    const error = new Error(result.message || "Something went wrong") as Error & { status?: number };
    throw error;
  }

  return result.data;
};

export const apiGet = <T>(endpoint: string) => {
  return apiRequest<T>(endpoint);
};

export const apiPost = <T>(endpoint: string, body?: unknown) => {
  return apiRequest<T>(endpoint, {
    method: "POST",
    ...(body !== undefined && {
      body: JSON.stringify(body),
    }),
  });
};

export const apiPatch = <T>(endpoint: string, body?: unknown) => {
  return apiRequest<T>(endpoint, {
    method: "PATCH",
    ...(body !== undefined && {
      body: JSON.stringify(body),
    }),
  });
};

export const apiPut = <T>(endpoint: string, body?: unknown) => {
  return apiRequest<T>(endpoint, {
    method: "PUT",
    ...(body !== undefined && {
      body: JSON.stringify(body),
    }),
  });
};

export const apiDelete = <T = null>(endpoint: string) => {
  return apiRequest<T>(endpoint, {
    method: "DELETE",
  });
};
