const STORAGE_KEY = "instamed_search_loc";

// Default matches Connaught Place, New Delhi where the seeded demo pharmacies live.
export const FALLBACK_LOCATION = {
  latitude: 28.6315,
  longitude: 77.2167,
  label: "Connaught Place (demo default)",
};

export function loadActiveLocation(user) {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        typeof parsed?.latitude === "number" &&
        typeof parsed?.longitude === "number"
      ) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }

  if (
    typeof user?.default_latitude === "number" &&
    typeof user?.default_longitude === "number"
  ) {
    return {
      latitude: user.default_latitude,
      longitude: user.default_longitude,
      label: "Your saved default pin",
    };
  }

  return FALLBACK_LOCATION;
}

export function saveActiveLocation(loc) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
  } catch {
    // Ignore storage errors
  }
}
