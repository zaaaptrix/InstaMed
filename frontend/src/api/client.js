const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(
  /\/+$/,
  ""
);

const TOKEN_STORAGE_KEY = "instamed_token";

let unauthorizedHandler = null;

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy-mode errors cleanly.
  }
}

export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function extractErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const first = data.detail[0];
    const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : null;
    const msg = first.msg || fallback;
    return field && field !== "body" ? `${field}: ${msg}` : msg;
  }
  return fallback;
}

export async function apiRequest(path, options = {}) {
  const { method = "GET", body, token, auth = true, headers = {} } = options;

  const finalHeaders = { ...headers };
  let finalBody = body;

  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders["Content-Type"] = "application/json";
    finalBody = JSON.stringify(body);
  }

  const bearerToken = token !== undefined ? token : auth ? getStoredToken() : null;
  if (bearerToken) {
    finalHeaders.Authorization = `Bearer ${bearerToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: finalBody,
    });
  } catch {
    throw new ApiError(
      "Service is waking up or temporarily unavailable. Please wait a moment and try again.",
      0
    );
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => null);
  }

  if (!response.ok) {
    if (response.status === 401 && auth && typeof unauthorizedHandler === "function") {
      unauthorizedHandler();
    }
    const message = extractErrorMessage(data, `Request failed (${response.status})`);
    throw new ApiError(message, response.status, data);
  }

  return data;
}

export { API_BASE_URL };
