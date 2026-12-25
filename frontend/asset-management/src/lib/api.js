export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "https://asset-management-1-0mj8.onrender.com"
).replace(/\/+$/, "");

const TOKEN_KEY = "authToken";
const EXPIRES_AT_KEY = "authExpiresAt";
const USER_KEY = "authUser";

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY) || "";
}

export function getSessionExpiry() {
  const raw = sessionStorage.getItem(EXPIRES_AT_KEY);
  if (raw === null || raw === "") return null;
  const ts = Number(raw);
  return Number.isFinite(ts) ? ts : null;
}

export function setSession({ token, expiresAt, user } = {}) {
  if (!token) {
    clearSession();
    return;
  }
  const ts =
    typeof expiresAt === "number"
      ? expiresAt
      : typeof expiresAt === "string" && expiresAt.trim() !== ""
        ? Number.isFinite(Number(expiresAt))
          ? Number(expiresAt)
          : Date.parse(expiresAt)
        : NaN;

  sessionStorage.setItem(TOKEN_KEY, token);
  if (Number.isFinite(ts)) {
    sessionStorage.setItem(EXPIRES_AT_KEY, String(ts));
  } else {
    sessionStorage.removeItem(EXPIRES_AT_KEY);
  }
  if (user !== undefined) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(EXPIRES_AT_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export function isSessionValid() {
  const token = getToken();
  const ts = getSessionExpiry();
  return Boolean(token) && Number.isFinite(ts) && Date.now() < ts;
}

export async function apiFetch(path, options = {}) {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = { ...(options.headers || {}) };

  const token = getToken();
  const hasAuthHeader = Object.keys(headers).some(
    (k) => k.toLowerCase() === "authorization"
  );
  if (token && !hasAuthHeader) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  const isRawBinaryOrParams =
    (typeof Blob !== "undefined" && options.body instanceof Blob) ||
    (typeof URLSearchParams !== "undefined" &&
      options.body instanceof URLSearchParams);

  let body = options.body;
  if (body !== undefined && body !== null && !isFormData) {
    if (typeof body === "object" && !isRawBinaryOrParams) {
      body = JSON.stringify(body);
    }
    const hasContentType = Object.keys(headers).some(
      (k) => k.toLowerCase() === "content-type"
    );
    if (typeof body === "string" && !hasContentType) {
      headers["Content-Type"] = "application/json";
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
    body,
    credentials: "include",
  });

  const contentType = response.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (response.status === 401) {
    clearSession();
    throw new Error(
      data?.error || data?.message || `Request failed (${response.status})`
    );
  }

  if (!response.ok) {
    throw new Error(
      data?.error || data?.message || `Request failed (${response.status})`
    );
  }

  return data;
}
