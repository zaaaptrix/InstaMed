import { Loader2 } from "lucide-react";

export default function SubmitButton({
  loading = false,
  disabled = false,
  children,
  className = "",
}) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className={`btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-xl bg-pine hover:bg-pine-hover active:bg-pine-dark text-white text-sm font-semibold py-2.5 px-4 shadow-[0_1px_2px_rgba(15,92,77,0.25),0_6px_16px_-8px_rgba(15,92,77,0.45)] focus:outline-none focus-visible:ring-3 focus-visible:ring-pine/30 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${className}`}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      <span className="inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
