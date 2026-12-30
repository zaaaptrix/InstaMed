import { apiRequest } from "./client";

export function createReservation(shopId, items) {
  return apiRequest("/reservations", {
    method: "POST",
    body: {
      shop_id: shopId,
      items: items.map((i) => ({
        medicine_id: i.medicine_id,
        quantity: i.quantity,
      })),
    },
  });
}

export function getMyOrders(statusFilter = "") {
  const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
  return apiRequest(`/reservations/me${qs}`);
}

export function cancelOrder(reservationId) {
  return apiRequest(`/reservations/${reservationId}/cancel`, {
    method: "POST",
  });
}

export function getShopOrders(statusFilter = "") {
  const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
  return apiRequest(`/reservations/shop${qs}`);
}

export function acceptOrder(reservationId) {
  return apiRequest(`/reservations/${reservationId}/accept`, {
    method: "POST",
  });
}

export function rejectOrder(reservationId) {
  return apiRequest(`/reservations/${reservationId}/reject`, {
    method: "POST",
  });
}

export function collectOrder(reservationId) {
  return apiRequest(`/reservations/${reservationId}/collect`, {
    method: "POST",
  });
}

export function markNoShowOrder(reservationId) {
  return apiRequest(`/reservations/${reservationId}/no-show`, {
    method: "POST",
  });
}
