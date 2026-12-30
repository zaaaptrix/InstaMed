import { Radar } from "lucide-react";

const OPTIONS = [1, 3, 5, 10, 20];

export default function RadiusSelector({ value, onChange }) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-surface border border-line p-1.5 shadow-[0_1px_2px_rgba(22,27,24,0.03)]">
      <span className="inline-flex items-center gap-1 px-2 font-mono text-[10px] uppercase tracking-wider text-skybrand font-medium">
        <Radar className="w-3.5 h-3.5" />
        Radius
      </span>
      {OPTIONS.map((km) => {
        const active = value === km;
        return (
          <button
            key={km}
            type="button"
            onClick={() => onChange(km)}
            className={`btn-tactile rounded-xl px-2.5 py-1 text-xs font-mono font-semibold cursor-pointer ${
              active
                ? "bg-skybrand text-white shadow-[0_2px_6px_-1px_rgba(45,125,161,0.45)]"
                : "text-muted hover:text-skybrand hover:bg-skybrand-soft"
            }`}
          >
            {km} km
          </button>
        );
      })}
    </div>
  );
}
