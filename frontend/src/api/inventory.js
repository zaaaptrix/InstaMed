import { apiRequest } from "./client";

export function getMyInventory() {
  return apiRequest("/inventory/me");
}

export function addInventoryItem(payload) {
  return apiRequest("/inventory/me", {
    method: "POST",
    body: payload,
  });
}

export function updateInventoryItem(itemId, stockQuantity) {
  return apiRequest(`/inventory/me/${itemId}`, {
    method: "PATCH",
    body: { stock_quantity: stockQuantity },
  });
}

export function deleteInventoryItem(itemId) {
  return apiRequest(`/inventory/me/${itemId}`, {
    method: "DELETE",
  });
}
