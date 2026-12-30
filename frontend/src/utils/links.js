export function getGoogleMapsDirectionsUrl(destLat, destLng, originLat, originLng) {
  const params = new URLSearchParams({
    api: "1",
    destination: `${destLat},${destLng}`,
  });
  if (typeof originLat === "number" && typeof originLng === "number") {
    params.set("origin", `${originLat},${originLng}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function getTelHref(phone) {
  if (!phone) return null;
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : null;
}
