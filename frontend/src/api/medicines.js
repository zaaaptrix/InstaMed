import { apiRequest } from "./client";

export const MEDICINE_TYPES = [
  "tablet",
  "syrup",
  "capsule",
  "cream",
  "gel",
  "serum",
  "drops",
  "injection",
  "inhaler",
  "ointment",
];

export function listMedicines({ q = "", medicineType = "", limit = 50 } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (medicineType) params.set("medicine_type", medicineType);
  if (limit) params.set("limit", String(limit));
  const qs = params.toString();
  return apiRequest(`/medicines${qs ? `?${qs}` : ""}`, { auth: false });
}

export function createMedicine(payload) {
  return apiRequest("/medicines", {
    method: "POST",
    body: payload,
  });
}
