const TOKEN_KEY = "aleva.accessToken";
const USER_KEY = "aleva.user";

let accessToken: string | null = null;
let authenticatedUser: Record<string, unknown> | null = null;
let initialization: Promise<boolean> | null = null;
let logoutChannel: BroadcastChannel | null = null;

export const isAuthSessionEndpoint = (path: string) =>
  ["/api/auth/login", "/api/auth/request-code", "/api/auth/verify-code", "/api/auth/logout"]
    .some((endpoint) => path.split("?")[0] === endpoint);

function readStoredSession() {
  if (typeof window === "undefined") return;
  try {
    accessToken = window.localStorage.getItem(TOKEN_KEY);
    const storedUser = window.localStorage.getItem(USER_KEY);
    authenticatedUser = storedUser ? JSON.parse(storedUser) : null;
  } catch {
    accessToken = null;
    authenticatedUser = null;
  }
}

export const authStorage = {
  getToken: () => accessToken,
  getUser: () => authenticatedUser,
  setToken: (token: string, user?: object) => {
    accessToken = token;
    if (user) authenticatedUser = user as Record<string, unknown>;
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
      if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // Keep the in-memory session usable if browser storage is unavailable.
    }
    if (typeof window !== "undefined") window.dispatchEvent(new Event("auth-change"));
  },
  removeToken: () => {
    accessToken = null;
    authenticatedUser = null;
    try {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(USER_KEY);
    } catch {
      // The in-memory session is still cleared if browser storage is unavailable.
    }
    if (typeof window !== "undefined") window.dispatchEvent(new Event("auth-change"));
  },
};

/** Hydrate the browser session once; server components intentionally remain unauthenticated. */
export function initializeAuth(): Promise<boolean> {
  if (!initialization) {
    initialization = Promise.resolve().then(() => {
      readStoredSession();
      return Boolean(accessToken);
    });
  }
  return initialization;
}

export function isProtectedApiRequest(endpoint: string, method = "GET"): boolean {
  const path = endpoint.split("?")[0];
  if (path === "/api/auth/me") return true;
  if (/^\/api\/(admin|studio\/galleries|studio\/moods)(?:\/|$)/.test(path)) return true;
  if (/^\/api\/studio\/bookings(?:\/|$)/.test(path)) {
    return method.toUpperCase() !== "POST" || path.includes("payment-proof");
  }
  return /^\/api\/(cart\/history|favorites)(?:\/|$)/.test(path);
}

/** Resolve the latest local token before protected calls; public and auth endpoints bypass this. */
export async function getRequestToken(endpoint: string, method = "GET"): Promise<string | null> {
  if (isAuthSessionEndpoint(endpoint)) return null;
  await initializeAuth();
  const token = authStorage.getToken();
  if (isProtectedApiRequest(endpoint, method) && !token) {
    throw new Error("Please sign in to continue.");
  }
  return token;
}

export function clearSessionAndRedirectToLogin(): void {
  authStorage.removeToken();
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("auth-logout"));
  if (window.location.pathname === "/" && new URLSearchParams(window.location.search).get("auth") === "login") return;
  window.location.assign("/?auth=login");
}

export async function logout(): Promise<void> {
  authStorage.removeToken();
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("auth-logout"));
  if ("BroadcastChannel" in window) {
    logoutChannel ??= new BroadcastChannel("auth-session");
    logoutChannel.postMessage({ type: "logout" });
  }
  initialization = Promise.resolve(false);
}

if (typeof window !== "undefined" && "BroadcastChannel" in window) {
  logoutChannel = new BroadcastChannel("auth-session");
  logoutChannel.addEventListener("message", (event) => {
    if (event.data?.type === "logout") {
      authStorage.removeToken();
      window.dispatchEvent(new Event("auth-logout"));
    }
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === TOKEN_KEY || event.key === USER_KEY) {
      readStoredSession();
      window.dispatchEvent(new Event("auth-change"));
    } else if (event.key === "auth-logout") {
      authStorage.removeToken();
      window.dispatchEvent(new Event("auth-logout"));
    }
  });
}
