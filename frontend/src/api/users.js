import { apiRequest } from "./client";

export function getMyProfile() {
  return apiRequest("/users/me");
}

export function updateMyProfile(payload) {
  return apiRequest("/users/me", {
    method: "PATCH",
    body: payload,
  });
}

export function changeMyPassword(currentPassword, newPassword) {
  return apiRequest("/users/me/change-password", {
    method: "POST",
    body: {
      current_password: currentPassword,
      new_password: newPassword,
    },
  });
}
