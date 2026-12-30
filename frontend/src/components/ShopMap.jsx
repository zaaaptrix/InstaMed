import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function createUserPinIcon() {
  return L.divIcon({
    className: "instamed-pin-icon",
    html: `
      <div style="width:20px;height:20px;border-radius:9999px;background:#2c6b8a;border:3px solid #fff;box-shadow:0 0 0 6px rgba(44,107,138,0.22),0 3px 8px rgba(0,0,0,0.22);"></div>
    `,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function createShopPinIcon(active = false) {
  const color = active ? "#151a17" : "#0f5c4d";
  const size = active ? 36 : 30;
  const h = active ? 44 : 38;
  return L.divIcon({
    className: "instamed-pin-icon",
    html: `
      <div class="instamed-pin-drop" style="width:${size}px;height:${h}px;">
        <svg viewBox="0 0 34 42" width="${size}" height="${h}" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M17 1C8.163 1 1 8.163 1 17c0 11.2 16 23.5 16 23.5S33 28.2 33 17C33 8.163 25.837 1 17 1Z" fill="${color}" stroke="white" stroke-width="2.4"/>
          <path d="M17 11.5v10M12 16.5h10" stroke="white" stroke-width="2.8" stroke-linecap="round"/>
        </svg>
      </div>
    `,
    iconSize: [size, h],
    iconAnchor: [size / 2, h - 2],
    popupAnchor: [0, -(h - 6)],
  });
}

export default function ShopMap({
  centerLat,
  centerLng,
  radiusKm = 3,
  shops = [],
  highlightedShopId = null,
  onSelectShop,
  heightClass = "h-[440px]",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const circleRef = useRef(null);
  const userMarkerRef = useRef(null);
  const shopMarkersRef = useRef(new Map());

  // Init map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    const t = setTimeout(() => map.invalidateSize(), 260);

    return () => {
      clearTimeout(t);
      map.remove();
      mapRef.current = null;
      circleRef.current = null;
      userMarkerRef.current = null;
      shopMarkersRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update user marker & radius circle + fit bounds smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!userMarkerRef.current) {
      userMarkerRef.current = L.marker([centerLat, centerLng], {
        icon: createUserPinIcon(),
        zIndexOffset: 500,
      })
        .bindPopup("<strong>Your search pin</strong>")
        .addTo(map);
    } else {
      userMarkerRef.current.setLatLng([centerLat, centerLng]);
    }

    if (!circleRef.current) {
      circleRef.current = L.circle([centerLat, centerLng], {
        radius: radiusKm * 1000,
        color: "#2c6b8a",
        weight: 1.75,
        dashArray: "6 6",
        fillColor: "#2c6b8a",
        fillOpacity: 0.07,
      }).addTo(map);
    } else {
      circleRef.current.setLatLng([centerLat, centerLng]);
      circleRef.current.setRadius(radiusKm * 1000);
    }

    map.fitBounds(circleRef.current.getBounds(), { padding: [24, 24], maxZoom: 15 });
  }, [centerLat, centerLng, radiusKm]);

  // Update shop pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove stale pins
    shopMarkersRef.current.forEach((marker) => marker.remove());
    shopMarkersRef.current.clear();

    shops.forEach((shop) => {
      const isHighlighted = shop.id === highlightedShopId;
      const marker = L.marker([shop.latitude, shop.longitude], {
        icon: createShopPinIcon(isHighlighted),
        zIndexOffset: isHighlighted ? 400 : 100,
      }).addTo(map);

      const safeName = shop.name.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const safeAddr = (shop.address || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      marker.bindPopup(
        `<div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:170px;">
          <div style="font-weight:700;font-size:13px;color:#161b18;margin-bottom:2px;">${safeName}</div>
          ${safeAddr ? `<div style="font-size:11px;color:#58655d;margin-bottom:6px;">${safeAddr}</div>` : ""}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;">
            <span style="font-family:'IBM Plex Mono',monospace;color:#2c6b8a;font-weight:600;">${shop.distance_km.toFixed(2)} km</span>
            <a href="/shops/${shop.id}?lat=${centerLat}&lng=${centerLng}" style="color:#0f5c4d;font-weight:700;text-decoration:none;">View store →</a>
          </div>
        </div>`
      );

      if (onSelectShop) {
        marker.on("click", () => onSelectShop(shop.id));
      }

      shopMarkersRef.current.set(shop.id, marker);
    });
  }, [shops, highlightedShopId, centerLat, centerLng, onSelectShop]);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-line bg-sage/40 shadow-[0_2px_12px_-6px_rgba(22,27,24,0.12)]`}
    >
      <div ref={containerRef} className="w-full h-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex items-center gap-2 rounded-xl bg-white/92 backdrop-blur-sm border border-line px-2.5 py-1.5 text-[10px] font-mono text-muted shadow-sm">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-skybrand border border-white shadow-sm" />
          You
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-pine" />
          Pharmacy
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-ink" />
          Selected
        </span>
      </div>
    </div>
  );
}
