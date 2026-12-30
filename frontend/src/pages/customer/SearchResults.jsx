import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpDown,
  Clock,
  Filter,
  Loader2,
  MapPin,
  Package,
  SlidersHorizontal,
} from "lucide-react";
import { MEDICINE_TYPES } from "../../api/medicines";
import { searchShopsByMedicine } from "../../api/shops";
import LocationPicker from "../../components/LocationPicker";
import RadiusSelector from "../../components/RadiusSelector";
import SearchBar from "../../components/SearchBar";
import ShopCard from "../../components/ShopCard";
import ShopMap from "../../components/ShopMap";
import { useAuth } from "../../context/AuthContext";
import { loadActiveLocation, saveActiveLocation } from "../../utils/searchLocation";

const SORT_OPTIONS = [
  { id: "distance", label: "Nearest", icon: MapPin },
  { id: "stock", label: "Most stock", icon: Package },
  { id: "recent", label: "Recently updated", icon: Clock },
];

export default function SearchResults() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const fallbackLoc = loadActiveLocation(user);

  const qParam = searchParams.get("q") || "";
  const lat = Number(searchParams.get("lat")) || fallbackLoc.latitude;
  const lng = Number(searchParams.get("lng")) || fallbackLoc.longitude;
  const radiusKm = Number(searchParams.get("radius")) || 3;
  const medicineType = searchParams.get("type") || "";
  const sort = searchParams.get("sort") || "distance";
  const includeOutOfStock = searchParams.get("oos") === "true";

  const [inputQuery, setInputQuery] = useState(qParam);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hoveredShopId, setHoveredShopId] = useState(null);

  useEffect(() => {
    setInputQuery(qParam);
  }, [qParam]);

  const updateParams = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(patch).forEach(([k, v]) => {
        if (v === "" || v === null || v === undefined || v === false) {
          next.delete(k);
        } else {
          next.set(k, String(v));
        }
      });
      if (!next.get("lat")) next.set("lat", String(lat));
      if (!next.get("lng")) next.set("lng", String(lng));
      if (!next.get("radius")) next.set("radius", String(radiusKm));
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams, lat, lng, radiusKm]
  );

  useEffect(() => {
    if (!qParam.trim()) {
      setResults([]);
      return;
    }
    let active = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const data = await searchShopsByMedicine({
          q: qParam,
          lat,
          lng,
          radiusKm,
          medicineType,
          includeOutOfStock,
          sort,
        });
        if (active) setResults(data);
      } catch (err) {
        if (active) setError(err.message || "Search failed. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [qParam, lat, lng, radiusKm, medicineType, includeOutOfStock, sort]);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
      <div className="space-y-4 animate-enter">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/"
            className="btn-tactile inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-pine"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to nearby stores
          </Link>

          <button
            type="button"
            onClick={() => setPickerOpen((o) => !o)}
            className={`btn-tactile inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              pickerOpen
                ? "bg-skybrand text-white border-skybrand"
                : "bg-surface border-line text-ink hover:bg-skybrand-soft hover:border-skybrand-border hover:text-skybrand"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 icon-hop" />
            {pickerOpen ? "Hide pin map" : "Change location"}
          </button>
        </div>

        <SearchBar
          value={inputQuery}
          onChange={setInputQuery}
          onSubmit={(val) => updateParams({ q: val.trim() })}
          size="md"
          submitLabel="Search"
        />

        {pickerOpen && (
          <div className="animate-pop rounded-2xl bg-surface border border-line p-4 shadow-sm">
            <LocationPicker
              latitude={lat}
              longitude={lng}
              onChange={({ latitude, longitude }) => {
                saveActiveLocation({
                  latitude,
                  longitude,
                  label: "Custom dropped pin",
                });
                updateParams({ lat: latitude, lng: longitude });
              }}
              accentColor="#2c6b8a"
              heightClass="h-60"
            />
          </div>
        )}

        {/* Filters & Sort Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <RadiusSelector
            value={radiusKm}
            onChange={(km) => updateParams({ radius: km })}
          />

          <div className="inline-flex items-center gap-1.5 rounded-2xl bg-surface border border-line px-3 py-1.5 shadow-[0_1px_2px_rgba(22,27,24,0.03)]">
            <Filter className="w-3.5 h-3.5 text-muted" />
            <select
              value={medicineType}
              onChange={(e) => updateParams({ type: e.target.value })}
              aria-label="Filter by medicine type"
              className="bg-transparent text-xs font-semibold text-ink outline-none capitalize cursor-pointer"
            >
              <option value="">All types</option>
              {MEDICINE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-surface border border-line p-1 shadow-[0_1px_2px_rgba(22,27,24,0.03)]">
            <span className="inline-flex items-center gap-1 px-2 font-mono text-[10px] uppercase tracking-wider text-muted">
              <ArrowUpDown className="w-3 h-3" />
              Sort
            </span>
            {SORT_OPTIONS.map(({ id, label, icon: Icon }) => {
              const active = sort === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateParams({ sort: id })}
                  className={`btn-tactile inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    active
                      ? "bg-pine text-white shadow-sm"
                      : "text-muted hover:text-ink hover:bg-sage/70"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {label}
                </button>
              );
            })}
          </div>

          <label className="btn-tactile inline-flex items-center gap-2 rounded-2xl bg-surface border border-line px-3 py-2 text-xs font-semibold text-ink cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeOutOfStock}
              onChange={(e) => updateParams({ oos: e.target.checked ? "true" : false })}
              className="accent-pine w-3.5 h-3.5 cursor-pointer"
            />
            Show out of stock
          </label>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
          {qParam ? (
            <>
              Results for <span className="text-pine">“{qParam}”</span>
            </>
          ) : (
            "Search for a medicine"
          )}
        </h1>
        {qParam && !loading && (
          <p className="text-xs font-mono text-muted">
            {results.length} matching shop{results.length === 1 ? "" : "s"} within {radiusKm} km
          </p>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-coral-soft border border-coral-border px-4 py-3 text-xs text-[#803017]">
          {error}
        </div>
      )}

      {/* Results Split View */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-3.5">
          {loading ? (
            <div className="rounded-2xl bg-surface border border-line p-10 flex flex-col items-center gap-2 text-muted">
              <Loader2 className="w-5 h-5 animate-spin text-pine" />
              <p className="text-xs font-medium">Searching nearby pharmacies...</p>
            </div>
          ) : !qParam.trim() ? (
            <div className="rounded-2xl bg-surface border border-dashed border-line p-10 text-center space-y-1">
              <p className="text-sm font-bold text-ink">Type a medicine name above</p>
              <p className="text-xs text-muted">
                Typos are welcome — PostgreSQL trigram search finds close matches.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="animate-pop rounded-2xl bg-surface border border-dashed border-line p-10 text-center space-y-3">
              <p className="text-sm font-bold text-ink">
                No matching stock found within {radiusKm} km
              </p>
              <p className="text-xs text-muted">
                Try increasing your radius, turning on “Show out of stock”, or checking spelling.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {radiusKm < 20 && (
                  <button
                    type="button"
                    onClick={() => updateParams({ radius: Math.min(20, radiusKm * 2) })}
                    className="btn-tactile rounded-xl bg-skybrand-soft border border-skybrand-border hover:bg-skybrand hover:text-white text-skybrand text-xs font-semibold px-3.5 py-2 cursor-pointer"
                  >
                    Expand radius
                  </button>
                )}
                {!includeOutOfStock && (
                  <button
                    type="button"
                    onClick={() => updateParams({ oos: "true" })}
                    className="btn-tactile rounded-xl bg-amberbrand-soft border border-amberbrand-border hover:bg-amberbrand hover:text-white text-[#8a5b08] text-xs font-semibold px-3.5 py-2 cursor-pointer"
                  >
                    Show out-of-stock shops
                  </button>
                )}
              </div>
            </div>
          ) : (
            results.map((shop) => (
              <ShopCard
                key={shop.id}
                shop={shop}
                originLat={lat}
                originLng={lng}
                highlighted={hoveredShopId === shop.id}
                onHover={setHoveredShopId}
                onLeave={() => setHoveredShopId(null)}
              />
            ))
          )}
        </div>

        <div className="lg:col-span-6 lg:sticky lg:top-22">
          <ShopMap
            centerLat={lat}
            centerLng={lng}
            radiusKm={radiusKm}
            shops={results}
            highlightedShopId={hoveredShopId}
            onSelectShop={(id) => setHoveredShopId(id)}
            heightClass="h-[480px]"
          />
        </div>
      </div>
    </main>
  );
}
