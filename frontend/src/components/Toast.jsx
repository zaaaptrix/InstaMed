import { useEffect } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const STYLES = {
  success: {
    box: "bg-sage border-sage-strong text-pine-dark",
    icon: CheckCircle2,
    iconColor: "text-pine",
  },
  error: {
    box: "bg-coral-soft border-coral-border text-[#7a3118]",
    icon: AlertCircle,
    iconColor: "text-coral",
  },
  info: {
    box: "bg-skybrand-soft border-skybrand-border text-[#164459]",
    icon: Info,
    iconColor: "text-skybrand",
  },
};

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 3800);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const style = STYLES[toast.type] || STYLES.info;
  const Icon = style.icon;

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] animate-pop">
      <div
        role="status"
        className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-[0_12px_30px_-10px_rgba(22,27,24,0.2)] ${style.box}`}
      >
        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${style.iconColor}`} />
        <p className="text-xs font-semibold leading-relaxed flex-1">{toast.message}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="p-0.5 rounded-md hover:bg-black/5 cursor-pointer"
        >
          <X className="w-3.5 h-3.5 opacity-70" />
        </button>
      </div>
    </div>
  );
}
