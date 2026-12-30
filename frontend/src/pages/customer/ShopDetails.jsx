import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  Loader2,
  MapPin,
  Minus,
  Navigation,
  Package,
  Phone,
  Plus,
  Search,
  ShoppingBag,
} from "lucide-react";
import { getShopDetail } from "../../api/shops";
import { getTypeBadgeClass } from "../../components/MedicineSelect";
import ShopMap from "../../components/ShopMap";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { formatRelativeTime } from "../../utils/formatTime";
import { getGoogleMapsDirectionsUrl, getTelHref } from "../../utils/links";

export default function ShopDetails() {
  const { shopId } = useParams();
  const [searchParams] = useSearchParams();
  const originLat = searchParams.get("lat") ? Number(searchParams.get("lat")) : undefined;
  const originLng = searchParams.get("lng") ? Number(searchParams.get("lng")) : undefined;

  const { user } = useAuth();
  const { cart, totalUnits, addItem, updateQuantity, getItemQuantity, openCart } = useCart();
  const isChemist = user?.role === "chemist";

  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [includeOutOfStock, setIncludeOutOfStock] = useState(false);
  const [filterText, setFilterText] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const data = await getShopDetail(shopId, {
          lat: originLat,
          lng: originLng,
          includeOutOfStock,
        });
        if (active) setShop(data);
      } catch (err) {
        if (active) setError(err.message || "Could not load pharmacy details.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [shopId, originLat, originLng, includeOutOfStock]);

  const filteredInventory = useMemo(() => {
    if (!shop?.inventory) return [];
    const q = filterText.trim().toLowerCase();
    if (!q) return shop.inventory;
    return shop.inventory.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.strength.toLowerCase().includes(q) ||
        i.medicine_type.toLowerCase().includes(q)
    );
  }, [shop, filterText]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted">
        <Loader2 className="w-6 h-6 animate-spin text-pine" />
        <p className="text-sm font-medium">Loading pharmacy details...</p>
      </div>
    );
  }

  if (error || !shop) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="rounded-2xl bg-surface border border-line p-8 space-y-3">
          <h1 className="text-xl font-bold text-ink">Pharmacy not found</h1>
          <p className="text-sm text-muted">{error || "This store may have been removed."}</p>
          <Link
            to="/"
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-pine text-white text-sm font-semibold px-4 py-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Explore
          </Link>
        </div>
      </main>
    );
  }

  const directionsUrl = getGoogleMapsDirectionsUrl(
    shop.latitude,
    shop.longitude,
    originLat,
    originLng
  );
  const telHref = getTelHref(shop.phone);
  const cartForThisShop = cart.shop?.id === shop.id && totalUnits > 0;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-24 space-y-6">
      <Link
        to="/"
        className="btn-tactile inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-pine"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to nearby stores
      </Link>

      {/* Store Header Card */}
      <section className="animate-enter rounded-3xl bg-surface border border-line p-6 sm:p-8 grid lg:grid-cols-12 gap-6 items-center shadow-[0_1px_2px_rgba(22,27,24,0.04)]">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage border border-sage-strong px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-pine">
              <Package className="w-3 h-3" />
              {shop.inventory.length} listed
            </span>
            {typeof shop.distance_km === "number" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-skybrand-soft border border-skybrand-border px-3 py-0.5 font-mono text-[11px] font-semibold text-skybrand">
                {shop.distance_km.toFixed(2)} km away
              </span>
            )}
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
              {shop.name}
            </h1>
            {shop.address && (
              <p className="text-sm text-muted flex items-start gap-2 leading-relaxed">
                <MapPin className="w-4 h-4 text-skybrand shrink-0 mt-0.5" />
                <span>{shop.address}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {telHref && (
              <a
                href={telHref}
                className="btn-tactile inline-flex items-center gap-2 rounded-xl border border-line bg-white hover:bg-canvas text-ink text-sm font-semibold px-4 py-2.5"
              >
                <Phone className="w-4 h-4 text-muted" />
                <span>{shop.phone}</span>
              </a>
            )}
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-skybrand hover:bg-skybrand-hover text-white text-sm font-semibold px-4 py-2.5 shadow-sm"
            >
              <Navigation className="w-4 h-4 icon-hop" />
              <span>Get Directions</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <ShopMap
            centerLat={shop.latitude}
            centerLng={shop.longitude}
            radiusKm={0.5}
            shops={[{ ...shop, distance_km: shop.distance_km ?? 0 }]}
            highlightedShopId={shop.id}
            heightClass="h-56"
          />
        </div>
      </section>

      {/* Public Available Inventory */}
      <section className="animate-enter-delayed rounded-2xl bg-surface border border-line overflow-hidden shadow-[0_1px_2px_rgba(22,27,24,0.04)]">
        <div className="p-4 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter medicines at this store..."
              className="w-full rounded-xl border border-line bg-canvas/55 pl-10 pr-3.5 py-2 text-sm outline-none focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12"
            />
          </div>

          <label className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-canvas border border-line px-3 py-2 text-xs font-semibold text-ink cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeOutOfStock}
              onChange={(e) => setIncludeOutOfStock(e.target.checked)}
              className="accent-pine w-3.5 h-3.5 cursor-pointer"
            />
            Show out of stock
          </label>
        </div>

        {filteredInventory.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-bold text-ink">No medicines match.</p>
            <p className="text-xs text-muted">
              Try clearing your filter or enabling “Show out of stock”.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 p-4">
            {filteredInventory.map((item) => {
              const avail = item.available_quantity;
              const inCartQty = getItemQuantity(shop.id, item.medicine_id);
              const pillStyle =
                avail === 0
                  ? "bg-coral-soft border-coral-border text-coral"
                  : avail <= 5
                    ? "bg-amberbrand-soft border-amberbrand-border text-[#8a5b08]"
                    : "bg-sage border-sage-strong text-pine";

              return (
                <div
                  key={item.medicine_id}
                  className={`card-interactive rounded-xl border p-4 space-y-3 flex flex-col justify-between ${
                    inCartQty > 0
                      ? "bg-sage/35 border-pine/45"
                      : "bg-canvas/45 border-line"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-ink truncate">
                          {item.name}
                        </h3>
                        <p className="text-xs font-mono text-muted">{item.strength}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${getTypeBadgeClass(
                          item.medicine_type
                        )}`}
                      >
                        {item.medicine_type}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-mono font-bold tabular-nums ${pillStyle}`}
                      >
                        {avail === 0 ? "Out of stock" : `${avail} available`}
                      </span>
                      <span className="text-[10px] font-mono text-muted inline-flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {formatRelativeTime(item.last_updated)}
                      </span>
                    </div>
                  </div>

                  {!isChemist && avail > 0 && (
                    inCartQty > 0 ? (
                      <div className="flex items-center justify-between rounded-xl bg-white border border-sage-strong p-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.medicine_id, inCartQty - 1)}
                          aria-label="Remove one"
                          className="btn-tactile w-8 h-7 rounded-lg hover:bg-coral-soft hover:text-coral inline-flex items-center justify-center text-ink cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-mono font-bold text-pine tabular-nums">
                          {inCartQty} in request
                        </span>
                        <button
                          type="button"
                          disabled={inCartQty >= avail}
                          onClick={() => updateQuantity(item.medicine_id, inCartQty + 1)}
                          aria-label="Add one more"
                          className="btn-tactile w-8 h-7 rounded-lg hover:bg-sage hover:text-pine inline-flex items-center justify-center text-ink disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          addItem(shop, {
                            medicine_id: item.medicine_id,
                            name: item.name,
                            strength: item.strength,
                            medicine_type: item.medicine_type,
                            maxAvailable: avail,
                          })
                        }
                        className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-pine border border-line hover:border-pine text-ink hover:text-white text-xs font-semibold py-2 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 icon-hop" />
                        Add to request
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Sticky floating cart bar when adding items at this store */}
      {!isChemist && cartForThisShop && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 animate-pop w-[calc(100%-2rem)] max-w-md">
          <button
            type="button"
            onClick={openCart}
            className="btn-tactile w-full flex items-center justify-between gap-3 rounded-2xl bg-pine hover:bg-pine-hover text-white px-5 py-3.5 shadow-[0_14px_34px_-8px_rgba(15,92,77,0.65)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-bold">
              <span className="w-7 h-7 rounded-lg bg-white/18 text-white text-xs font-mono font-bold inline-flex items-center justify-center">
                {totalUnits}
              </span>
              Review order request
            </span>
            <ShoppingBag className="w-4 h-4 icon-hop" />
          </button>
        </div>
      )}
    </main>
  );
}
