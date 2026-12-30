import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, Loader2, MapPin, RotateCcw } from "lucide-react";
import { useLocation } from "../hooks/useLocation";

// Default map center (Connaught Place, New Delhi — matches seeded demo shops)
const DEFAULT_CENTER = [28.6315, 77.2167];

function createPinIcon(accentColor = "#2c6b8a") {
  return L.divIcon({
    className: "instamed-pin-icon",
    html: `
      <div class="instamed-pin-drop" style="width:34px;height:42px;">
        <svg viewBox="0 0 34 42" width="34" height="42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M17 1C8.163 1 1 8.163 1 17c0 11.2 16 23.5 16 23.5S33 28.2 33 17C33 8.163 25.837 1 17 1Z" fill="${accentColor}" stroke="white" stroke-width="2.5"/>
          <circle cx="17" cy="16.5" r="6" fill="white"/>
        </svg>
      </div>
    `,
    iconSize: [34, 42],
    iconAnchor: [17, 40],
  });
}

export default function LocationPicker({
  latitude,
  longitude,
  onChange,
  accentColor = "#2c6b8a",
  allowClear = false,
  heightClass = "h-72",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const { locate, locating, locationError, clearLocationError } = useLocation();
  const hasCoords =
    typeof latitude === "number" &&
    !Number.isNaN(latitude) &&
    typeof longitude === "number" &&
    !Number.isNaN(longitude);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = hasCoords ? [latitude, longitude] : DEFAULT_CENTER;
    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: hasCoords ? 15 : 13,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (event) => {
      const nextLat = Number(event.latlng.lat.toFixed(6));
      const nextLng = Number(event.latlng.lng.toFixed(6));
      onChangeRef.current({ latitude: nextLat, longitude: nextLng });
    });

    mapRef.current = map;

    // Ensure proper tile layout after CSS enter animation completes
    const resizeTimer = setTimeout(() => map.invalidateSize(), 260);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync marker position with props
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasCoords) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    if (!markerRef.current) {
      const marker = L.marker([latitude, longitude], {
        draggable: true,
        icon: createPinIcon(accentColor),
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onChangeRef.current({
          latitude: Number(pos.lat.toFixed(6)),
          longitude: Number(pos.lng.toFixed(6)),
        });
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([latitude, longitude]);
    }
  }, [hasCoords, latitude, longitude, accentColor]);

  const handleUseGps = async () => {
    clearLocationError();
    const coords = await locate();
    if (coords) {
      onChange(coords);
      mapRef.current?.flyTo([coords.latitude, coords.longitude], 15, {
        duration: 0.7,
      });
    }
  };

  const handleClear = () => {
    clearLocationError();
    onChange({ latitude: null, longitude: null });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-skybrand-soft border border-skybrand-border hover:bg-skybrand hover:text-white text-skybrand text-xs font-semibold px-3 py-2 cursor-pointer disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5 icon-hop" />
            )}
            <span>{locating ? "Locating..." : "Use my GPS"}</span>
          </button>

          {allowClear && hasCoords && (
            <button
              type="button"
              onClick={handleClear}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-line bg-white hover:bg-coral-soft hover:border-coral-border hover:text-coral text-muted text-xs font-semibold px-3 py-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear pin
            </button>
          )}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg bg-canvas border border-line px-2.5 py-1 font-mono text-[11px] text-muted">
          <MapPin className="w-3 h-3 text-skybrand" />
          {hasCoords
            ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
            : "Click map to drop pin"}
        </span>
      </div>

      {locationError && (
        <p className="animate-alert rounded-xl bg-amberbrand-soft border border-amberbrand-border px-3 py-2 text-xs text-[#7c5308]">
          {locationError}
        </p>
      )}

      <div
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-line shadow-inner bg-sage/40`}
      >
        <div ref={containerRef} className="w-full h-full" />
      </div>

      <p className="text-[11px] text-muted">
        Tip: Click anywhere on the map or drag the pin to fine-tune the exact spot.
      </p>
    </div>
  );
}
