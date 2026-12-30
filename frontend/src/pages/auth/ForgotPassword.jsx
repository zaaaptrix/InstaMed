import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { requestPasswordReset } from "../../api/auth";
import AuthLayout from "../../components/AuthLayout";
import SubmitButton from "../../components/SubmitButton";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sentMessage, setSentMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email.trim());
      setSentMessage(res.message);
    } catch (err) {
      setError(err.message || "Could not process request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email linked to your account and we’ll send a reset link."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-pine hover:text-pine-dark underline-offset-4 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to sign in
        </Link>
      }
    >
      {sentMessage ? (
        <div className="space-y-4 animate-enter">
          <div className="w-11 h-11 rounded-xl bg-sage border border-sage-strong text-pine inline-flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-ink">Check your inbox</h2>
            <p className="text-sm text-muted leading-relaxed">{sentMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSentMessage("");
              setEmail("");
            }}
            className="btn-tactile w-full rounded-xl border border-line bg-white hover:bg-sage/60 text-sm font-semibold text-ink py-2.5 cursor-pointer"
          >
            Try another email
          </button>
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

          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-xs font-semibold text-ink">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-all duration-150 focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12"
            />
          </div>

          <SubmitButton loading={submitting}>
            {!submitting && <Mail className="w-4 h-4" />}
            <span>Send reset link</span>
          </SubmitButton>
        </form>
      )}
    </AuthLayout>
  );
}
