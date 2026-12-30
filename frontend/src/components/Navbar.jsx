import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Compass,
  LogOut,
  ShoppingBag,
  Store,
  UserRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import BrandLogo from "./BrandLogo";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { totalUnits, openCart } = useCart();
  const navigate = useNavigate();

  const isChemist = isAuthenticated && user.role === "chemist";
  const isCustomer = isAuthenticated && user.role === "customer";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navItemClass = ({ isActive }) =>
    `btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium ${
      isActive
        ? "bg-sage text-pine border border-sage-strong"
        : "text-muted hover:text-ink hover:bg-sage/60 border border-transparent"
    }`;

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/88 backdrop-blur-md border-b border-line">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 lg:gap-5">
          <Link to="/" className="focus:outline-none btn-tactile inline-block">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/" end className={navItemClass}>
              <Compass className="w-4 h-4 icon-hop" />
              Explore
            </NavLink>
            {isCustomer && (
              <NavLink to="/orders" className={navItemClass}>
                <ShoppingBag className="w-4 h-4 icon-hop" />
                My Orders
              </NavLink>
            )}
            {isChemist && (
              <NavLink
                to="/chemist"
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#111c29] hover:bg-[#214e78] text-white px-3 py-1.5 text-xs font-semibold"
              >
                <Store className="w-3.5 h-3.5" />
                Open Chemist Portal
              </NavLink>
            )}
            {isAuthenticated && (
              <NavLink to="/profile" className={navItemClass}>
                <UserRound className="w-4 h-4 icon-hop" />
                Profile
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {!isChemist && (
            <button
              type="button"
              onClick={openCart}
              aria-label="Open order request cart"
              className="btn-tactile relative inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface hover:bg-sage hover:border-sage-strong hover:text-pine px-3 py-1.5 text-xs font-semibold text-ink cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 icon-hop" />
              <span className="hidden sm:inline">Cart</span>
              {totalUnits > 0 && (
                <span className="animate-pop inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-pine text-white text-[10px] font-mono font-bold">
                  {totalUnits}
                </span>
              )}
            </button>
          )}

          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="hidden sm:flex items-center gap-2 pr-1 btn-tactile"
              >
                <span
                  className="w-8 h-8 rounded-full bg-sage border border-sage-strong text-pine text-xs font-bold inline-flex items-center justify-center"
                >
                  {getInitials(user.name) || "U"}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-line bg-white hover:bg-coral-soft hover:border-coral-border hover:text-coral px-3 py-1.5 text-xs font-semibold text-ink cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 icon-nudge" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="btn-tactile rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-ink hover:bg-sage/70"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="btn-tactile rounded-xl bg-pine hover:bg-pine-hover px-3 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_2px_4px_rgba(15,92,77,0.25)]"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
