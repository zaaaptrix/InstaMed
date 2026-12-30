import { apiRequest } from "./client";

export function getMyShop() {
  return apiRequest("/shops/me");
}

export function createMyShop(payload) {
  return apiRequest("/shops/me", {
    method: "POST",
    body: payload,
  });
}

export function updateMyShop(payload) {
  return apiRequest("/shops/me", {
    method: "PATCH",
    body: payload,
  });
}

export function getNearbyShops({ lat, lng, radiusKm = 3 }) {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radius_km: String(radiusKm),
  });
  return apiRequest(`/shops/nearby?${params.toString()}`, { auth: false });
}

export function searchShopsByMedicine({
  q,
  lat,
  lng,
  radiusKm = 3,
  medicineType = "",
  includeOutOfStock = false,
  sort = "distance",
}) {
  const params = new URLSearchParams({
    q: q.trim(),
    lat: String(lat),
    lng: String(lng),
    radius_km: String(radiusKm),
    include_out_of_stock: String(includeOutOfStock),
    sort,
  });
  if (medicineType) params.set("medicine_type", medicineType);
  return apiRequest(`/shops/search?${params.toString()}`, { auth: false });
}

export function getShopDetail(shopId, { lat, lng, includeOutOfStock = false } = {}) {
  const params = new URLSearchParams({
    include_out_of_stock: String(includeOutOfStock),
  });
  if (typeof lat === "number" && typeof lng === "number") {
    params.set("lat", String(lat));
    params.set("lng", String(lng));
  }
  return apiRequest(`/shops/${shopId}?${params.toString()}`, { auth: false });
}
