import { Link } from "react-router-dom";
import { MapPin, ShieldCheck, Clock } from "lucide-react";
import BrandLogo from "./BrandLogo";

const HIGHLIGHTS = [
  {
    icon: MapPin,
    title: "Nearby stock first",
    text: "See medical stores within your chosen radius with live shelf availability.",
  },
  {
    icon: ShieldCheck,
    title: "Soft-hold reservations",
    text: "When a chemist accepts, your quantity is held aside until you arrive.",
  },
  {
    icon: Clock,
    title: "Skip pointless trips",
    text: "Know which pharmacy actually has it before stepping out the door.",
  },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-12">
      {/* Left editorial brand panel (desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 relative overflow-hidden bg-pine text-white flex-col justify-between p-10 xl:p-14">
        <div className="absolute inset-0 bg-apothecary-grid opacity-70 pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-white/6 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <Link to="/" className="inline-block focus:outline-none">
            <BrandLogo inverted size="lg" />
          </Link>
        </div>

        <div className="relative z-10 space-y-8 my-auto py-12">
          <div className="space-y-3 max-w-sm">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sage-strong/90">
              Neighborhood Pharmacy Network
            </p>
            <h2 className="text-3xl xl:text-4xl font-bold tracking-tight leading-[1.12]">
              Real medicine stock, down the street.
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              Built for people hunting urgent medicines and local chemists who want
              faster, more reliable pickups.
            </p>
          </div>

          <ul className="space-y-4 max-w-sm">
            {HIGHLIGHTS.map(({ icon: Icon, title: hTitle, text }) => (
              <li key={hTitle} className="flex items-start gap-3.5">
                <span className="mt-0.5 shrink-0 w-8 h-8 rounded-lg bg-white/10 border border-white/15 text-sage-strong inline-flex items-center justify-center">
                  <Icon className="w-4 h-4" strokeWidth={1.9} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{hTitle}</p>
                  <p className="text-xs text-white/70 leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/55 font-mono">
          instamed · local inventory discovery
        </p>
      </aside>

      {/* Right form workspace */}
      <section className="lg:col-span-7 xl:col-span-7 flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[440px] animate-enter">
          <div className="mb-7 space-y-1.5">
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-muted leading-relaxed">{subtitle}</p>
            )}
          </div>

          <div className="bg-surface border border-line rounded-2xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,28,25,0.04),0_12px_32px_-16px_rgba(23,28,25,0.08)]">
            {children}
          </div>

          {footer && <div className="mt-5 text-center text-sm text-muted">{footer}</div>}
        </div>
      </section>
    </div>
  );
}
