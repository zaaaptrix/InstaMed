import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Package,
  Store,
  UserRound,
} from "lucide-react";
import { getMyInventory } from "../../api/inventory";
import { getShopOrders } from "../../api/reservations";
import { useAuth } from "../../context/AuthContext";

const MODULES = [
  {
    to: "/chemist/orders",
    icon: ClipboardList,
    badge: "Live",
    title: "Incoming Order Requests",
    text: "Accept, reject, mark collected, or release no-show holds with auto-polling.",
    iconStyle: "bg-canvas border-line text-ink",
    badgeStyle: "bg-sage text-pine border-sage-strong",
  },
  {
    to: "/chemist/inventory",
    icon: Package,
    badge: "Live",
    title: "Inventory & Custom Medicines",
    text: "Adjust shelf stock, inspect reserved holds, and add new unlisted medicines.",
    iconStyle: "bg-canvas border-line text-ink",
    badgeStyle: "bg-sage text-pine border-sage-strong",
  },
  {
    to: "/chemist/shop",
    icon: Store,
    badge: "Live",
    title: "Shop Profile & Map Pin",
    text: "Set your pharmacy name, phone number, street address, and PostGIS map location.",
    iconStyle: "bg-canvas border-line text-ink",
    badgeStyle: "bg-sage text-pine border-sage-strong",
  },
  {
    to: "/profile",
    icon: UserRound,
    badge: "Live",
    title: "Account & Password",
    text: "Update your personal contact details and password anytime.",
    iconStyle: "bg-canvas border-line text-ink",
    badgeStyle: "bg-sage text-pine border-sage-strong",
  },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({
    pending: 0,
    accepted: 0,
    skus: 0,
    lowStock: 0,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [orders, inv] = await Promise.all([
          getShopOrders().catch(() => []),
          getMyInventory().catch(() => []),
        ]);
        if (!active) return;
        setCounts({
          pending: orders.filter((o) => o.status === "pending").length,
          accepted: orders.filter((o) => o.status === "accepted").length,
          skus: inv.length,
          lowStock: inv.filter((i) => i.available_quantity <= 5).length,
        });
      } catch {
        // Leave zeros quietly when shop isn't set up yet
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const kpis = [
    {
      label: "Pending Orders",
      value: counts.pending,
      icon: Clock,
      to: "/chemist/orders",
      wrap: "bg-surface border-line",
      iconWrap: counts.pending > 0 ? "bg-amberbrand-soft border border-amberbrand-border text-[#8a5b08]" : "bg-canvas border border-line text-muted",
    },
    {
      label: "Ready for Pickup",
      value: counts.accepted,
      icon: CheckCircle2,
      to: "/chemist/orders",
      wrap: "bg-surface border-line",
      iconWrap: counts.accepted > 0 ? "bg-skybrand-soft border border-skybrand-border text-skybrand" : "bg-canvas border border-line text-muted",
    },
    {
      label: "Medicines Listed",
      value: counts.skus,
      icon: Package,
      to: "/chemist/inventory",
      wrap: "bg-surface border-line",
      iconWrap: "bg-sage border border-sage-strong text-pine",
    },
    {
      label: "Low / Out Stock",
      value: counts.lowStock,
      icon: AlertTriangle,
      to: "/chemist/inventory",
      wrap: "bg-surface border-line",
      iconWrap: counts.lowStock > 0 ? "bg-coral-soft border border-coral-border text-coral" : "bg-canvas border border-line text-muted",
    },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <section className="rounded-3xl bg-pine text-white p-7 sm:p-10 relative overflow-hidden animate-enter shadow-[0_14px_36px_-18px_rgba(33,78,120,0.5)]">
        <div className="absolute inset-0 bg-apothecary-grid opacity-55 pointer-events-none" />
        <div className="absolute -bottom-20 -right-16 w-64 h-64 rounded-full bg-white/6 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-sage-strong">
              Chemist Workspace
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Hello, {user.name}
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              Manage incoming order requests, live shelf stock, and your store pin.
            </p>
          </div>
          <Link
            to="/chemist/orders"
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-white hover:bg-sage text-pine text-sm font-semibold px-4 py-2.5 shadow-sm"
          >
            <ClipboardList className="w-4 h-4" />
            Review Orders
            <ArrowRight className="w-4 h-4 icon-nudge" />
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 animate-enter-delayed">
        {kpis.map(({ label, value, icon: Icon, to, wrap, iconWrap }) => (
          <Link
            key={label}
            to={to}
            className={`card-interactive rounded-2xl border p-4 flex items-center gap-3.5 ${wrap}`}
          >
            <span className={`w-10 h-10 rounded-xl shrink-0 inline-flex items-center justify-center shadow-sm ${iconWrap}`}>
              <Icon className="w-4.5 h-4.5" />
            </span>
            <div>
              <p className="text-2xl font-extrabold tabular-nums text-ink leading-none">
                {value}
              </p>
              <p className="text-[11px] font-semibold text-muted mt-1">{label}</p>
            </div>
          </Link>
        ))}
      </section>

      <section className="grid sm:grid-cols-2 gap-4 animate-enter-delayed">
        {MODULES.map(({ to, icon: Icon, badge, title, text, iconStyle, badgeStyle }) => (
          <Link
            key={title}
            to={to}
            className="btn-tactile card-interactive rounded-2xl bg-surface border border-line hover:border-pine/40 p-6 space-y-3 block"
          >
            <div className="flex items-center justify-between">
              <span className={`w-10 h-10 rounded-xl border inline-flex items-center justify-center ${iconStyle}`}>
                <Icon className="w-5 h-5 icon-hop" />
              </span>
              <span className={`font-mono text-[10px] uppercase tracking-wider rounded-full border px-2.5 py-0.5 font-semibold ${badgeStyle}`}>
                {badge}
              </span>
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-ink flex items-center gap-1.5">
                {title}
                <ArrowRight className="w-4 h-4 text-muted icon-nudge" />
              </h2>
              <p className="text-xs text-muted leading-relaxed">{text}</p>
            </div>
          </Link>
        ))}
      </section>
    </main>
  );
}
