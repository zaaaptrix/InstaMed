import { Search, X } from "lucide-react";

const RADIUS_OPTIONS = [1, 3, 5, 10, 20];

export function getRadiusOptions() {
  return RADIUS_OPTIONS;
}

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = "Search medicine (e.g. paracetmol, Dolo 650, insulin)...",
  submitLabel = "Find stock",
  size = "md",
}) {
  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit?.(value);
  };

  const isLg = size === "lg";

  return (
    <form
      onSubmit={handleFormSubmit}
      className={`group flex items-center gap-2 rounded-2xl bg-surface border border-line shadow-[0_2px_6px_rgba(22,27,24,0.04),0_14px_30px_-18px_rgba(15,92,77,0.18)] transition-all duration-200 focus-within:border-pine focus-within:ring-4 focus-within:ring-pine/12 ${
        isLg ? "p-2 pl-4" : "p-1.5 pl-3.5"
      }`}
    >
      <Search
        className={`shrink-0 text-pine transition-transform duration-200 group-focus-within:scale-110 ${
          isLg ? "w-5 h-5" : "w-4 h-4"
        }`}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`flex-1 min-w-0 bg-transparent text-ink placeholder:text-muted/65 outline-none ${
          isLg ? "text-sm sm:text-base py-1.5" : "text-sm py-1.5"
        }`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="btn-tactile p-1.5 rounded-xl text-muted hover:text-coral hover:bg-coral-soft cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      <button
        type="submit"
        className={`btn-tactile shrink-0 rounded-xl bg-pine hover:bg-pine-hover text-white font-semibold shadow-[0_2px_4px_rgba(15,92,77,0.22)] cursor-pointer ${
          isLg ? "px-5 py-2.5 text-sm" : "px-4 py-2 text-xs sm:text-sm"
        }`}
      >
        {submitLabel}
      </button>
    </form>
  );
}
