import { apiRequest } from "./client";

export function signupUser(payload) {
  return apiRequest("/auth/signup", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function loginUser(payload) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function fetchCurrentUser(token) {
  return apiRequest("/auth/me", {
    method: "GET",
    token,
    auth: true,
  });
}

export function requestPasswordReset(email) {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    body: { email },
    auth: false,
  });
}

export function confirmPasswordReset(token, newPassword) {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    body: { token, new_password: newPassword },
    auth: false,
  });
}
