import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Store, UserRound } from "lucide-react";
import AuthLayout from "../../components/AuthLayout";
import PasswordField from "../../components/PasswordField";
import SubmitButton from "../../components/SubmitButton";
import { useAuth } from "../../context/AuthContext";

const ROLES = [
  { id: "customer", label: "Customer", icon: UserRound },
  { id: "chemist", label: "Chemist", icon: Store },
];

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState("customer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        role,
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || null,
        age: age.trim() ? Number(age) : null,
      };
      const user = await signup(payload);
      navigate(user.role === "chemist" ? "/chemist" : "/", { replace: true });
    } catch (err) {
      setError(err.message || "Could not create account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-all duration-150 focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12";

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join as a customer searching nearby or a chemist listing live stock."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-pine hover:text-pine-dark underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Sliding pill role switcher */}
        <div
          role="radiogroup"
          aria-label="Account type"
          className="relative grid grid-cols-2 rounded-xl bg-canvas border border-line p-1"
        >
          <span
            aria-hidden="true"
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-white border border-line shadow-[0_1px_3px_rgba(23,28,25,0.07)] transition-transform duration-200 ease-out ${
              role === "chemist" ? "translate-x-[calc(100%+4px)]" : "translate-x-0"
            }`}
          />
          {ROLES.map(({ id, label, icon: Icon }) => {
            const active = role === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setRole(id)}
                className={`relative z-10 inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 cursor-pointer ${
                  active ? "text-pine" : "text-muted hover:text-ink"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>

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
          <label htmlFor="name" className="block text-xs font-semibold text-ink">
            Full name
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={role === "chemist" ? "e.g. Dr. Priya Verma" : "e.g. Aarav Sharma"}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-email" className="block text-xs font-semibold text-ink">
            Email address
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="phone" className="block text-xs font-semibold text-ink">
              Phone <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91-98100-00000"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="age" className="block text-xs font-semibold text-ink">
              Age <span className="font-normal text-muted">(opt.)</span>
            </label>
            <input
              id="age"
              type="number"
              min={1}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="25"
              className={inputClass}
            />
          </div>
        </div>

        <PasswordField
          id="signup-password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          autoComplete="new-password"
          minLength={8}
        />

        <div className="pt-1">
          <SubmitButton loading={submitting}>
            <span>
              Create {role === "chemist" ? "chemist" : "customer"} account
            </span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </SubmitButton>
        </div>
      </form>
    </AuthLayout>
  );
}
