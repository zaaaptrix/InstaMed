import { useEffect, useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { listMedicines } from "../api/medicines";

const TYPE_BADGE_MAP = {};

// Keep dosage types neutrally styled so semantic status colors (in stock, low, out, reserved) stand out.
export function getTypeBadgeClass() {
  return "bg-canvas text-muted border-line";
}

export default function MedicineSelect({
  selected,
  onSelect,
  onRequestCustom,
  excludeIds = [],
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const meds = await listMedicines({ q: query, limit: 25 });
        if (active) setResults(meds);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const excludeSet = new Set(excludeIds);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search medicines (typo-tolerant, e.g. paracetmol)..."
          className="w-full rounded-xl border border-line bg-canvas/60 pl-10 pr-9 py-2.5 text-sm text-ink placeholder:text-muted/70 outline-none transition-all duration-150 focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12"
        />
        {loading && (
          <Loader2 className="w-4 h-4 text-pine animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
        )}
      </div>

      <div className="max-h-56 overflow-y-auto rounded-xl border border-line bg-canvas/30 divide-y divide-line">
        {results.length === 0 && !loading ? (
          <div className="p-4 text-center space-y-2">
            <p className="text-xs text-muted">
              No matching medicine found for “{query}”.
            </p>
            {onRequestCustom && (
              <button
                type="button"
                onClick={() => onRequestCustom(query.trim())}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-sage border border-sage-strong hover:bg-pine hover:border-pine hover:text-white text-pine text-xs font-semibold px-3 py-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 icon-hop" />
                Add “{query.trim() || "new medicine"}” to catalog
              </button>
            )}
          </div>
        ) : (
          results.map((med) => {
            const alreadyAdded = excludeSet.has(med.id);
            const isSelected = selected?.id === med.id;
            return (
              <button
                key={med.id}
                type="button"
                disabled={alreadyAdded}
                onClick={() => onSelect(med)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                  alreadyAdded
                    ? "opacity-50 cursor-not-allowed bg-canvas/60"
                    : isSelected
                      ? "bg-sage border-l-3 border-pine cursor-pointer"
                      : "hover:bg-white cursor-pointer"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">
                    {med.name}
                  </p>
                  <p className="text-xs font-mono text-muted">{med.strength}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${getTypeBadgeClass(
                      med.medicine_type
                    )}`}
                  >
                    {med.medicine_type}
                  </span>
                  {alreadyAdded && (
                    <span className="text-[10px] font-semibold text-muted">
                      In stock
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {onRequestCustom && (
        <button
          type="button"
          onClick={() => onRequestCustom(query.trim())}
          className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line bg-canvas/50 hover:bg-sage/60 hover:border-sage-strong hover:text-pine text-muted text-xs font-semibold py-2 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 icon-hop" />
          Can’t find it? Add a new unlisted medicine
        </button>
      )}
    </div>
  );
}
