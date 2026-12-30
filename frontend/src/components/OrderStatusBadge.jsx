import {
  Ban,
  CheckCircle2,
  Clock,
  PackageCheck,
  UserX,
  XCircle,
} from "lucide-react";

const STATUS_MAP = {
  pending: {
    label: "Pending",
    icon: Clock,
    className: "bg-amberbrand-soft border-amberbrand-border text-[#8a5b08]",
  },
  accepted: {
    label: "Accepted · Ready",
    icon: CheckCircle2,
    className: "bg-skybrand-soft border-skybrand-border text-skybrand",
  },
  collected: {
    label: "Collected",
    icon: PackageCheck,
    className: "bg-sage border-sage-strong text-pine",
  },
  rejected: {
    label: "Rejected",
    icon: XCircle,
    className: "bg-coral-soft border-coral-border text-coral",
  },
  cancelled: {
    label: "Cancelled",
    icon: Ban,
    className: "bg-canvas border-line text-muted",
  },
  no_show: {
    label: "Hold Released",
    icon: UserX,
    className: "bg-coral-soft/70 border-coral-border text-[#8a3a1e]",
  },
};

export default function OrderStatusBadge({ status }) {
  const meta = STATUS_MAP[status] || STATUS_MAP.pending;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${meta.className}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
