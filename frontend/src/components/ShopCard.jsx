import { Link } from "react-router-dom";
import { ArrowRight, Clock, MapPin, Navigation, Package, Phone } from "lucide-react";
import { formatRelativeTime } from "../utils/formatTime";
import { getGoogleMapsDirectionsUrl, getTelHref } from "../utils/links";
import { getTypeBadgeClass } from "./MedicineSelect";

export default function ShopCard({
  shop,
  originLat,
  originLng,
  highlighted = false,
  onHover,
  onLeave,
}) {
  const directionsUrl = getGoogleMapsDirectionsUrl(
    shop.latitude,
    shop.longitude,
    originLat,
    originLng
  );
  const telHref = getTelHref(shop.phone);
  const hasMatches = Array.isArray(shop.matches) && shop.matches.length > 0;

  return (
    <article
      onMouseEnter={() => onHover?.(shop.id)}
      onMouseLeave={() => onLeave?.()}
      className={`card-interactive rounded-2xl bg-surface border p-5 space-y-4 ${
        highlighted
          ? "border-pine ring-2 ring-pine/15 shadow-[0_6px_20px_-10px_rgba(15,92,77,0.22)]"
          : "border-line"
      }`}
    >
      {/* Top row: name + distance badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <Link
            to={`/shops/${shop.id}?lat=${originLat}&lng=${originLng}`}
            className="text-base font-bold text-ink hover:text-pine transition-colors inline-flex items-center gap-1.5 group"
          >
            <span className="truncate">{shop.name}</span>
            <ArrowRight className="w-3.5 h-3.5 text-muted group-hover:text-pine transition-transform duration-200 group-hover:translate-x-0.5 shrink-0" />
          </Link>
          {shop.address && (
            <p className="text-xs text-muted flex items-start gap-1.5 leading-relaxed">
              <MapPin className="w-3.5 h-3.5 text-skybrand shrink-0 mt-0.5" />
              <span>{shop.address}</span>
            </p>
          )}
        </div>

        <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-skybrand-soft border border-skybrand-border px-2.5 py-1 text-xs font-mono font-semibold text-skybrand tabular-nums">
          {shop.distance_km.toFixed(2)} km
        </span>
      </div>

      {/* Matching medicines OR nearby stocked summary */}
      {hasMatches ? (
        <ul className="space-y-2">
          {shop.matches.map((match) => {
            const avail = match.available_quantity;
            const pillStyle =
              avail === 0
                ? "bg-coral-soft border-coral-border text-coral"
                : avail <= 5
                  ? "bg-amberbrand-soft border-amberbrand-border text-[#8a5b08]"
                  : "bg-sage border-sage-strong text-pine";

            return (
              <li
                key={match.medicine_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas/70 border border-line/80 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-ink">{match.name}</span>
                    <span className="text-[11px] font-mono text-muted">
                      {match.strength}
                    </span>
                    <span
                      className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${getTypeBadgeClass(
                        match.medicine_type
                      )}`}
                    >
                      {match.medicine_type}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-muted inline-flex items-center gap-1 mt-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    Updated {formatRelativeTime(match.last_updated)}
                  </p>
                </div>

                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-mono font-bold tabular-nums ${pillStyle}`}
                >
                  {avail === 0 ? "Out of stock" : `${avail} available`}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex items-center gap-2 rounded-xl bg-sage/50 border border-sage-strong/70 px-3 py-2 text-xs text-pine-dark">
          <Package className="w-3.5 h-3.5 text-pine shrink-0" />
          <span>
            <strong className="font-mono">{shop.in_stock_count}</strong> medicine
            {shop.in_stock_count === 1 ? "" : "s"} currently in stock
          </span>
        </div>
      )}

      {/* Action row */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Link
          to={`/shops/${shop.id}?lat=${originLat}&lng=${originLng}`}
          className="btn-tactile flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-pine hover:bg-pine-hover text-white text-xs font-semibold px-3 py-2 shadow-sm"
        >
          View store
          <ArrowRight className="w-3.5 h-3.5 icon-nudge" />
        </Link>

        {telHref && (
          <a
            href={telHref}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-line bg-white hover:bg-canvas hover:border-ink/25 text-xs font-semibold text-ink px-3 py-2"
          >
            <Phone className="w-3.5 h-3.5" />
            Call
          </a>
        )}

        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-skybrand-soft border border-skybrand-border hover:bg-skybrand hover:text-white text-skybrand text-xs font-semibold px-3 py-2"
        >
          <Navigation className="w-3.5 h-3.5 icon-hop" />
          Directions
        </a>
      </div>
    </article>
  );
}
