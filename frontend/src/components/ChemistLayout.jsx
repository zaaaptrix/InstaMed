import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Store,
  UserRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "./BrandLogo";

const NAV_ITEMS = [
  { to: "/chemist", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/chemist/orders", label: "Orders", icon: ClipboardList },
  { to: "/chemist/inventory", label: "Inventory", icon: Package },
  { to: "/chemist/shop", label: "My Shop", icon: Store },
  { to: "/profile", label: "Account", icon: UserRound },
];

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export default function ChemistLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const sideLinkClass = ({ isActive }) =>
    `btn-tactile flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
      isActive
        ? "bg-white/14 text-white border border-white/15 shadow-sm"
        : "text-white/68 hover:text-white hover:bg-white/8 border border-transparent"
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `btn-tactile shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
      isActive
        ? "bg-white/16 text-white"
        : "text-white/70 hover:text-white hover:bg-white/8"
    }`;

  return (
    <div className="theme-chemist min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Midnight Navy Sidebar — distinct Chemist Portal theme */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen flex-col justify-between bg-[#111c29] text-white border-r border-black/15 p-5">
        <div className="space-y-6">
          <div className="space-y-3">
            <Link to="/chemist" className="inline-block focus:outline-none btn-tactile">
              <BrandLogo inverted />
            </Link>
            <div className="flex items-center gap-2 rounded-lg bg-white/8 border border-white/12 px-2.5 py-1.5">
              <span className="w-2 h-2 rounded-full bg-[#60a5fa] shrink-0" />
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/85">
                Chemist Portal
              </span>
            </div>
          </div>

          <nav className="space-y-1">
            <p className="px-3 pb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">
              Workspace
            </p>
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={sideLinkClass}>
                <Icon className="w-4 h-4 shrink-0 icon-hop" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom chemist identity & sign out */}
        <div className="space-y-3 pt-4 border-t border-white/10">
          <div className="flex items-center gap-2.5 px-1">
            <span className="w-9 h-9 rounded-full bg-pine border border-white/20 text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
              {getInitials(user?.name) || "C"}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-xs font-semibold text-white truncate">
                {user?.name}
              </p>
              <p className="text-[10px] font-mono text-white/55 truncate">
                {user?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/6 hover:bg-coral hover:border-coral text-white/85 hover:text-white py-2 px-3 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Midnight Navy Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#111c29] text-white border-b border-black/15">
        <div className="px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link to="/chemist" className="focus:outline-none">
              <BrandLogo inverted />
            </Link>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] rounded-md bg-white/10 border border-white/15 px-2 py-0.5 text-white/85">
              Chemist
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-tactile inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-coral px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            Out
          </button>
        </div>
        <nav className="px-3 pb-2.5 flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={mobileLinkClass}>
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Main Chemist Content Area */}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
