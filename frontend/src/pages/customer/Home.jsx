import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Crosshair, Loader2, MapPin, SlidersHorizontal, Sparkles } from "lucide-react";
import { getNearbyShops } from "../../api/shops";
import LocationPicker from "../../components/LocationPicker";
import RadiusSelector from "../../components/RadiusSelector";
import SearchBar from "../../components/SearchBar";
import ShopCard from "../../components/ShopCard";
import ShopMap from "../../components/ShopMap";
import { useAuth } from "../../context/AuthContext";
import { useLocation } from "../../hooks/useLocation";
import { loadActiveLocation, saveActiveLocation } from "../../utils/searchLocation";

const QUICK_SEARCHES = [
  "Paracetamol",
  "Dolo 650",
  "Cetirizine",
  "Salbutamol",
  "Vitamin D3",
];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { locate, locating, locationError } = useLocation();

  const [loc, setLoc] = useState(() => loadActiveLocation(user));
  const [radiusKm, setRadiusKm] = useState(3);
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);

  const [shops, setShops] = useState([]);
  const [loadingShops, setLoadingShops] = useState(true);
  const [shopsError, setShopsError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [hoveredShopId, setHoveredShopId] = useState(null);

  // Sync user's saved default location if no session pin was chosen yet
  useEffect(() => {
    setLoc((prev) => {
      if (prev.label !== "Connaught Place, New Delhi") return prev;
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
      return prev;
    });
  }, [user]);

  const updateLocation = useCallback((next) => {
    setLoc(next);
    saveActiveLocation(next);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingShops(true);
      setShopsError("");
      try {
        const data = await getNearbyShops({
          lat: loc.latitude,
          lng: loc.longitude,
          radiusKm,
        });
        if (active) setShops(data);
      } catch (err) {
        if (active) setShopsError(err.message || "Could not load nearby shops.");
      } finally {
        if (active) setLoadingShops(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loc.latitude, loc.longitude, radiusKm, reloadKey]);

  const goToSearch = (rawQuery) => {
    const cleaned = rawQuery.trim();
    if (!cleaned) return;
    const params = new URLSearchParams({
      q: cleaned,
      lat: String(loc.latitude),
      lng: String(loc.longitude),
      radius: String(radiusKm),
    });
    navigate(`/search?${params.toString()}`);
  };

  const handleUseGps = async () => {
    const coords = await locate();
    if (coords) {
      updateLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
        label: "Your current GPS",
      });
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Hero Search Section */}
      <section className="relative rounded-3xl bg-pine text-white p-6 sm:p-10 overflow-hidden animate-enter shadow-[0_18px_40px_-20px_rgba(15,92,77,0.55)]">
        <div className="absolute inset-0 bg-apothecary-grid opacity-55 pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-white/6 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-sage-strong">
              <Sparkles className="w-3 h-3" />
              Live Nearby Inventory
            </span>
            <span className="font-mono text-[11px] text-white/70">
              No login needed to search
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
            Find the medicine. <br className="hidden sm:block" />
            <span className="text-sage-strong">Skip the empty trips.</span>
          </h1>

          <div className="text-ink">
            <SearchBar
              value={query}
              onChange={setQuery}
              onSubmit={goToSearch}
              size="lg"
              submitLabel="Search stock"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-[11px] font-mono text-white/65">Try:</span>
            {QUICK_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => goToSearch(term)}
                className="btn-tactile rounded-full bg-white/12 hover:bg-white hover:text-pine border border-white/20 hover:border-white text-white text-xs font-medium px-3 py-1 cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Location & Radius Bar */}
      <section className="space-y-3 animate-enter-delayed">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-2xl bg-surface border border-line px-3.5 py-2 text-xs shadow-[0_1px_2px_rgba(22,27,24,0.03)]">
              <MapPin className="w-4 h-4 text-skybrand shrink-0" />
              <span className="font-semibold text-ink">{loc.label}</span>
              <span className="hidden sm:inline font-mono text-[11px] text-muted">
                ({loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)})
              </span>
            </span>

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
              <span>{locating ? "Locating..." : "Use GPS"}</span>
            </button>

            <button
              type="button"
              onClick={() => setPickerOpen((o) => !o)}
              className={`btn-tactile inline-flex items-center gap-1.5 rounded-xl border text-xs font-semibold px-3 py-2 cursor-pointer ${
                pickerOpen
                  ? "bg-skybrand text-white border-skybrand"
                  : "bg-surface border-line text-ink hover:bg-skybrand-soft hover:border-skybrand-border hover:text-skybrand"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 icon-hop" />
              <span>{pickerOpen ? "Hide pin map" : "Drop a pin"}</span>
            </button>
          </div>

          <RadiusSelector value={radiusKm} onChange={setRadiusKm} />
        </div>

        {locationError && (
          <p className="animate-alert rounded-xl bg-amberbrand-soft border border-amberbrand-border px-3.5 py-2 text-xs text-[#7c5308]">
            {locationError}
          </p>
        )}

        {pickerOpen && (
          <div className="animate-pop rounded-2xl bg-surface border border-line p-4 sm:p-5 shadow-sm">
            <LocationPicker
              latitude={loc.latitude}
              longitude={loc.longitude}
              onChange={({ latitude, longitude }) =>
                updateLocation({
                  latitude,
                  longitude,
                  label: "Custom dropped pin",
                })
              }
              accentColor="#2c6b8a"
              heightClass="h-64"
            />
          </div>
        )}
      </section>

      {/* Nearby Pharmacies Split View (List + Live Map) */}
      <section className="space-y-4 animate-enter-delayed">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-ink">
              Nearby Medical Stores
            </h2>
            <p className="text-xs text-muted">
              {loadingShops
                ? "Scanning pharmacies in your radius..."
                : `${shops.length} store${shops.length === 1 ? "" : "s"} found within ${radiusKm} km`}
            </p>
          </div>
        </div>

        {shopsError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-coral-soft border border-coral-border px-4 py-3 text-xs text-[#803017]">
            <span>{shopsError}</span>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="btn-tactile rounded-lg border border-coral-border bg-white hover:bg-coral hover:text-white px-3 py-1 font-semibold text-coral cursor-pointer"
            >
              Try again
            </button>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Shop list */}
          <div className="lg:col-span-5 space-y-3.5">
            {loadingShops ? (
              <div className="rounded-2xl bg-surface border border-line p-10 flex flex-col items-center gap-2 text-muted">
                <Loader2 className="w-5 h-5 animate-spin text-pine" />
                <p className="text-xs font-medium">Finding nearby stores...</p>
              </div>
            ) : shops.length === 0 ? (
              <div className="rounded-2xl bg-surface border border-dashed border-line p-8 text-center space-y-3">
                <p className="text-sm font-bold text-ink">
                  No stores within {radiusKm} km
                </p>
                <p className="text-xs text-muted">
                  Try widening your search radius or dropping your pin in another area.
                </p>
                <button
                  type="button"
                  onClick={() => setRadiusKm(10)}
                  className="btn-tactile rounded-xl bg-skybrand-soft border border-skybrand-border hover:bg-skybrand hover:text-white text-skybrand text-xs font-semibold px-4 py-2 cursor-pointer"
                >
                  Expand to 10 km
                </button>
              </div>
            ) : (
              shops.map((shop) => (
                <ShopCard
                  key={shop.id}
                  shop={shop}
                  originLat={loc.latitude}
                  originLng={loc.longitude}
                  highlighted={hoveredShopId === shop.id}
                  onHover={setHoveredShopId}
                  onLeave={() => setHoveredShopId(null)}
                />
              ))
            )}
          </div>

          {/* Interactive Leaflet map */}
          <div className="lg:col-span-7 lg:sticky lg:top-22">
            <ShopMap
              centerLat={loc.latitude}
              centerLng={loc.longitude}
              radiusKm={radiusKm}
              shops={shops}
              highlightedShopId={hoveredShopId}
              onSelectShop={(id) => setHoveredShopId(id)}
              heightClass="h-[460px]"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
