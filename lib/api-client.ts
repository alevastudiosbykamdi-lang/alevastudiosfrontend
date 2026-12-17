const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
import { trackedFetch } from "@/lib/network-status";
import {
  authStorage,
  clearSessionAndRedirectToLogin,
  getRequestToken,
  isAuthSessionEndpoint,
  isProtectedApiRequest,
} from "@/lib/auth-storage";

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const { headers, ...requestOptions } = options;

  const token = await getRequestToken(endpoint, requestOptions.method);
  const send = (requestToken: string | null) => trackedFetch(`${API_URL}${endpoint}`, {
    ...requestOptions,
    headers: {
      "Content-Type": "application/json",
      ...(requestToken
        ? { Authorization: `Bearer ${requestToken}` }
        : {}),
      ...headers,
    },
  });

  const response = await send(token);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (
      response.status === 401 &&
      !isAuthSessionEndpoint(endpoint) &&
      (isProtectedApiRequest(endpoint, requestOptions.method) || authStorage.getToken())
    ) {
      console.error("AUTH 401 REDIRECT", {
  endpoint,
  method: requestOptions.method ?? "GET",
  hasToken: Boolean(authStorage.getToken()),
  response: data,
});
      clearSessionAndRedirectToLogin();
    }
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}
