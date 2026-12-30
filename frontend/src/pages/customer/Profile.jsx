import { useEffect, useState } from "react";
import { KeyRound, MapPin, Save, UserRound } from "lucide-react";
import { changeMyPassword, updateMyProfile } from "../../api/users";
import LocationPicker from "../../components/LocationPicker";
import PasswordField from "../../components/PasswordField";
import SubmitButton from "../../components/SubmitButton";
import Toast from "../../components/Toast";
import { useAuth } from "../../context/AuthContext";

export default function Profile() {
  const { user, refreshUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [age, setAge] = useState(user?.age ?? "");
  const [lat, setLat] = useState(user?.default_latitude ?? null);
  const [lng, setLng] = useState(user?.default_longitude ?? null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setPhone(user.phone || "");
    setAge(user.age ?? "");
    setLat(user.default_latitude ?? null);
    setLng(user.default_longitude ?? null);
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateMyProfile({
        name: name.trim(),
        phone: phone.trim() || null,
        age: age === "" ? null : Number(age),
        default_latitude: lat,
        default_longitude: lng,
      });
      await refreshUser();
      setToast({ type: "success", message: "Profile and default location saved." });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Could not update profile." });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setToast({ type: "error", message: "New passwords do not match." });
      return;
    }
    setSavingPassword(true);
    try {
      await changeMyPassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setToast({ type: "success", message: "Password updated successfully." });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Could not change password." });
    } finally {
      setSavingPassword(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-line bg-canvas/55 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-all duration-150 focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12";

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <header className="animate-enter flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage border border-sage-strong px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-pine">
            <UserRound className="w-3 h-3" />
            Account Settings
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            Your Profile
          </h1>
          <p className="text-sm text-muted">
            Manage your contact info, default search pin, and password.
          </p>
        </div>
        <span className="rounded-xl bg-surface border border-line px-3.5 py-2 text-xs font-mono text-muted">
          {user?.email} ·{" "}
          <span className="uppercase text-pine font-semibold">{user?.role}</span>
        </span>
      </header>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Account & Location Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-surface border border-line rounded-2xl p-6 sm:p-7 space-y-6 animate-enter shadow-[0_1px_2px_rgba(22,27,24,0.04)]"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-line">
            <span className="w-8 h-8 rounded-lg bg-sage border border-sage-strong text-pine inline-flex items-center justify-center">
              <UserRound className="w-4 h-4" />
            </span>
            <h2 className="text-base font-bold text-ink">Personal Details</h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="prof-name" className="block text-xs font-semibold text-ink">
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="prof-phone" className="block text-xs font-semibold text-ink">
                  Phone number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91-98100-00000"
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="prof-age" className="block text-xs font-semibold text-ink">
                  Age
                </label>
                <input
                  id="prof-age"
                  type="number"
                  min={1}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Optional"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <div className="flex items-center gap-2.5 pb-2 border-b border-line">
              <span className="w-8 h-8 rounded-lg bg-skybrand-soft border border-skybrand-border text-skybrand inline-flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Default Location</h2>
                <p className="text-xs text-muted">
                  Used automatically when you search nearby stores.
                </p>
              </div>
            </div>

            <LocationPicker
              latitude={lat}
              longitude={lng}
              onChange={({ latitude: nextLat, longitude: nextLng }) => {
                setLat(nextLat);
                setLng(nextLng);
              }}
              accentColor="#2c6b8a"
              allowClear
              heightClass="h-64"
            />
          </div>

          <SubmitButton loading={savingProfile}>
            {!savingProfile && <Save className="w-4 h-4 icon-hop" />}
            <span>Save profile</span>
          </SubmitButton>
        </form>

        {/* Change Password Form */}
        <form
          onSubmit={handleChangePassword}
          className="lg:col-span-5 h-fit bg-surface border border-line rounded-2xl p-6 sm:p-7 space-y-5 animate-enter-delayed shadow-[0_1px_2px_rgba(22,27,24,0.04)]"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-line">
            <span className="w-8 h-8 rounded-lg bg-canvas border border-line text-ink inline-flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Change Password</h2>
              <p className="text-xs text-muted">Keep your account secure.</p>
            </div>
          </div>

          <PasswordField
            id="cur-pw"
            label="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
          />

          <PasswordField
            id="next-pw"
            label="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            minLength={8}
          />

          <PasswordField
            id="conf-pw"
            label="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            autoComplete="new-password"
            minLength={8}
          />

          <button
            type="submit"
            disabled={savingPassword}
            className="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-xl bg-pine hover:bg-pine-hover text-white text-sm font-semibold py-2.5 px-4 shadow-sm cursor-pointer disabled:opacity-60"
          >
            <KeyRound className="w-4 h-4" />
            <span>{savingPassword ? "Updating..." : "Update password"}</span>
          </button>
        </form>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
