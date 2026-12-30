export default function BrandLogo({ inverted = false, size = "md" }) {
  const iconBox = size === "lg" ? "w-10 h-10 rounded-xl" : "w-8 h-8 rounded-lg";
  const textSize = size === "lg" ? "text-xl" : "text-lg";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${iconBox} inline-flex items-center justify-center shadow-sm transition-transform duration-200 ${
          inverted ? "bg-white text-pine" : "bg-pine text-white"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className={size === "lg" ? "w-5 h-5" : "w-4 h-4"}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 4.5v15M4.5 12h15"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle
            cx="12"
            cy="12"
            r="2.1"
            className={inverted ? "fill-pine" : "fill-white"}
          />
        </svg>
      </span>
      <span
        className={`${textSize} font-bold tracking-tight ${
          inverted ? "text-white" : "text-ink"
        }`}
      >
        Insta<span className={inverted ? "text-sage-strong" : "text-pine"}>Med</span>
      </span>
    </span>
  );
}
