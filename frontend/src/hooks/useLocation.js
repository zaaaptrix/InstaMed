import { useCallback, useState } from "react";

export function useLocation() {
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  const locate = useCallback(() => {
    return new Promise((resolve) => {
      setLocationError("");

      if (!("geolocation" in navigator)) {
        setLocationError("Your browser does not support GPS geolocation.");
        resolve(null);
        return;
      }

      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocating(false);
          resolve({
            latitude: Number(position.coords.latitude.toFixed(6)),
            longitude: Number(position.coords.longitude.toFixed(6)),
          });
        },
        (err) => {
          setLocating(false);
          if (err.code === err.PERMISSION_DENIED) {
            setLocationError(
              "Location access was denied. Drag or click on the map to set your pin manually."
            );
          } else if (err.code === err.TIMEOUT) {
            setLocationError("GPS request timed out. Try clicking directly on the map.");
          } else {
            setLocationError("Could not detect your location. Click on the map to place a pin.");
          }
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  }, []);

  return { locate, locating, locationError, clearLocationError: () => setLocationError("") };
}
