import { Link, Navigate, useLocation } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted">
        <Loader2 className="w-6 h-6 animate-spin text-pine" />
        <p className="text-sm font-medium">Checking your session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-surface border border-line rounded-2xl p-8 text-center space-y-4 animate-enter shadow-sm">
          <div className="mx-auto w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 inline-flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-ink">Access restricted</h1>
            <p className="text-sm text-muted">
              This area is only available to{" "}
              <span className="font-semibold text-ink">
                {allowedRoles.join(" / ")}
              </span>{" "}
              accounts. You are signed in as a{" "}
              <span className="font-semibold text-ink">{user.role}</span>.
            </p>
          </div>
          <Link
            to="/"
            className="btn-tactile inline-flex items-center justify-center rounded-xl bg-pine hover:bg-pine-hover text-white text-sm font-semibold px-4 py-2"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
