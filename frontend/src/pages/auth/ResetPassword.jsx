import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, KeyRound } from "lucide-react";
import { confirmPasswordReset } from "../../api/auth";
import AuthLayout from "../../components/AuthLayout";
import PasswordField from "../../components/PasswordField";
import SubmitButton from "../../components/SubmitButton";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get("token") || "";

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!token.trim()) {
      setError("Reset token is missing. Open the full link from your email.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await confirmPasswordReset(token.trim(), newPassword);
      setDone(true);
    } catch (err) {
      setError(err.message || "Invalid or expired reset link.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick a strong password with at least 8 characters."
      footer={
        <Link
          to="/login"
          className="font-semibold text-pine hover:text-pine-dark underline-offset-4 hover:underline"
        >
          Return to sign in
        </Link>
      }
    >
      {done ? (
        <div className="space-y-4 animate-enter">
          <div className="w-11 h-11 rounded-xl bg-sage border border-sage-strong text-pine inline-flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-ink">Password updated</h2>
            <p className="text-sm text-muted">
              Your password has been reset. You can now sign in with your new
              password.
            </p>
          </div>
          <Link
            to="/login"
            className="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-xl bg-pine hover:bg-pine-hover text-white text-sm font-semibold py-2.5 px-4"
          >
            <span>Go to sign in</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="animate-alert flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {!initialToken && (
            <div className="space-y-1.5">
              <label htmlFor="reset-token" className="block text-xs font-semibold text-ink">
                Reset token
              </label>
              <input
                id="reset-token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste token from reset link"
                className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5 font-mono text-xs text-ink placeholder:text-muted/60 outline-none transition-all duration-150 focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12"
              />
            </div>
          )}

          <PasswordField
            id="new-password"
            label="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            minLength={8}
          />

          <PasswordField
            id="confirm-password"
            label="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            autoComplete="new-password"
            minLength={8}
          />

          <SubmitButton loading={submitting}>
            {!submitting && <KeyRound className="w-4 h-4" />}
            <span>Update password</span>
          </SubmitButton>
        </form>
      )}
    </AuthLayout>
  );
}
