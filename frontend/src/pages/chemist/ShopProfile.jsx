import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Loader2, MapPin, Package, Save, Store } from "lucide-react";
import { createMyShop, getMyShop, updateMyShop } from "../../api/shops";
import LocationPicker from "../../components/LocationPicker";
import SubmitButton from "../../components/SubmitButton";
import Toast from "../../components/Toast";

export default function ShopProfile() {
  const [loading, setLoading] = useState(true);
  const [isNew, setIsNew] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const shop = await getMyShop();
        if (!active) return;
        setName(shop.name || "");
        setPhone(shop.phone || "");
        setAddress(shop.address || "");
        setLat(shop.latitude);
        setLng(shop.longitude);
        setIsNew(false);
      } catch (err) {
        if (!active) return;
        if (err.status === 404) {
          setIsNew(true);
        } else {
          setToast({ type: "error", message: err.message || "Could not load shop profile." });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lat === null || lng === null) {
      setToast({
        type: "error",
        message: "Please drop a pin on the map or use GPS to set your shop location.",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
        latitude: lat,
        longitude: lng,
      };
      if (isNew) {
        await createMyShop(payload);
        setIsNew(false);
        setToast({
          type: "success",
          message: "Shop created! You can now add medicines to your inventory.",
        });
      } else {
        await updateMyShop(payload);
        setToast({ type: "success", message: "Shop profile updated successfully." });
      }
    } catch (err) {
      setToast({ type: "error", message: err.message || "Could not save shop profile." });
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-line bg-canvas/55 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-all duration-150 focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12";

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted">
        <Loader2 className="w-6 h-6 animate-spin text-pine" />
        <p className="text-sm font-medium">Loading your shop profile...</p>
      </div>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <header className="animate-enter flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage border border-sage-strong px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-pine">
            <Store className="w-3 h-3" />
            {isNew ? "First-Time Setup" : "Store Settings"}
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            {isNew ? "Set up your medical store" : "Shop Profile"}
          </h1>
          <p className="text-sm text-muted">
            Customers see your shop name, contact number, and map pin when searching.
          </p>
        </div>

        {!isNew && (
          <Link
            to="/chemist/inventory"
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-sage border border-sage-strong text-pine text-xs font-semibold px-3.5 py-2"
          >
            <Package className="w-3.5 h-3.5 icon-hop" />
            Manage Inventory
            <ArrowRight className="w-3.5 h-3.5 icon-nudge" />
          </Link>
        )}
      </header>

      <form
        onSubmit={handleSubmit}
        className="animate-enter bg-surface border border-line rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_1px_2px_rgba(22,27,24,0.04)]"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="shop-name" className="block text-xs font-semibold text-ink">
              Shop name
            </label>
            <input
              id="shop-name"
              type="text"
              required
              minLength={2}
              maxLength={160}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Verma Medical Store"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="shop-phone" className="block text-xs font-semibold text-ink">
              Contact number
            </label>
            <input
              id="shop-phone"
              type="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91-98100-11223"
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="shop-address" className="block text-xs font-semibold text-ink">
            Street address
          </label>
          <textarea
            id="shop-address"
            rows={2}
            maxLength={500}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Block, street, landmark, area"
            className={`${inputClass} resize-none`}
          />
        </div>

        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-2.5 pb-2 border-b border-line">
            <span className="w-8 h-8 rounded-lg bg-skybrand-soft border border-skybrand-border text-skybrand inline-flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-ink">Store Location Pin</h2>
              <p className="text-xs text-muted">
                Saved to PostGIS so nearby customers can discover your distance accurately.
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
            heightClass="h-80"
          />
        </div>

        <SubmitButton loading={saving}>
          {!saving && <Save className="w-4 h-4 icon-hop" />}
          <span>{isNew ? "Create shop profile" : "Save shop changes"}</span>
        </SubmitButton>
      </form>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
