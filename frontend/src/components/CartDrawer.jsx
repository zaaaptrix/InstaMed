import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { createReservation } from "../api/reservations";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { getTypeBadgeClass } from "./MedicineSelect";

export default function CartDrawer({ onOrderCreated }) {
  const { user, isAuthenticated } = useAuth();
  const {
    cart,
    totalUnits,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
    pendingSwitch,
    confirmSwitchShop,
    cancelSwitchShop,
  } = useCart();

  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    if (!isAuthenticated) {
      closeCart();
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    if (user.role !== "customer") {
      setError("Please sign in with a customer account to send order requests.");
      return;
    }
    if (!cart.shop || cart.items.length === 0) return;

    setSubmitting(true);
    try {
      const created = await createReservation(cart.shop.id, cart.items);
      clearCart();
      closeCart();
      onOrderCreated?.(created);
      navigate("/orders");
    } catch (err) {
      setError(err.message || "Could not submit order request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Switch-shop confirmation modal */}
      {pendingSwitch && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/45 backdrop-blur-[2px]"
          onClick={cancelSwitchShop}
        >
          <div
            className="animate-pop w-full max-w-sm rounded-2xl bg-surface border border-line shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-ink">Switch pharmacy?</h2>
              <p className="text-xs text-muted leading-relaxed">
                Your cart already has items from{" "}
                <strong className="text-ink">{cart.shop?.name}</strong>. Each
                order request goes to one store. Replace it with{" "}
                <strong className="text-ink">{pendingSwitch.shop.name}</strong>?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={cancelSwitchShop}
                className="btn-tactile rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink cursor-pointer"
              >
                Keep current
              </button>
              <button
                type="button"
                onClick={confirmSwitchShop}
                className="btn-tactile rounded-xl bg-coral hover:bg-coral-hover text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                Switch &amp; add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over cart drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-ink/35 backdrop-blur-[2px]"
          onClick={closeCart}
        >
          <aside
            className="animate-enter w-full max-w-md bg-surface h-full shadow-2xl border-l border-line flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-sage border border-sage-strong text-pine inline-flex items-center justify-center">
                  <ShoppingBag className="w-4.5 h-4.5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">Order Request</h2>
                  <p className="text-[11px] font-mono text-muted">
                    {totalUnits} unit{totalUnits === 1 ? "" : "s"} selected
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close order drawer"
                className="btn-tactile p-1.5 rounded-lg text-muted hover:text-ink hover:bg-canvas cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {cart.items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
                <span className="w-12 h-12 rounded-2xl bg-canvas border border-line text-muted inline-flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </span>
                <p className="text-sm font-bold text-ink">Your request cart is empty</p>
                <p className="text-xs text-muted max-w-xs">
                  Open any nearby pharmacy and add one or more medicines to request a pickup hold.
                </p>
              </div>
            ) : (
              <>
                <div className="px-5 py-3 bg-skybrand-soft/60 border-b border-skybrand-border/70 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Store className="w-4 h-4 text-skybrand shrink-0" />
                    <span className="text-xs font-bold text-[#164459] truncate">
                      {cart.shop?.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-[11px] font-semibold text-coral hover:underline cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {error && (
                    <div className="animate-alert flex items-start gap-2 rounded-xl bg-coral-soft border border-coral-border p-3 text-xs text-[#803017]">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-coral" />
                      <span>{error}</span>
                    </div>
                  )}

                  {cart.items.map((item) => (
                    <div
                      key={item.medicine_id}
                      className="rounded-xl border border-line bg-canvas/55 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ink truncate">
                            {item.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] font-mono text-muted">
                              {item.strength}
                            </span>
                            <span
                              className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase ${getTypeBadgeClass(
                                item.medicine_type
                              )}`}
                            >
                              {item.medicine_type}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.medicine_id)}
                          aria-label={`Remove ${item.name}`}
                          className="btn-tactile p-1 rounded-lg text-muted hover:text-coral hover:bg-coral-soft cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono text-muted">
                          Max {item.maxAvailable} available
                        </span>
                        <div className="inline-flex items-center gap-1 rounded-lg bg-white border border-line p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.medicine_id, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="btn-tactile w-6 h-6 rounded-md hover:bg-coral-soft hover:text-coral inline-flex items-center justify-center text-ink cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-xs font-mono font-bold text-ink tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.maxAvailable}
                            onClick={() =>
                              updateQuantity(item.medicine_id, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="btn-tactile w-6 h-6 rounded-md hover:bg-sage hover:text-pine inline-flex items-center justify-center text-ink disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-5 border-t border-line bg-canvas/40 space-y-2.5">
                  {!isAuthenticated && (
                    <p className="text-[11px] text-center text-muted">
                      Your cart is saved — you’ll be asked to sign in to submit.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded-xl bg-pine hover:bg-pine-hover text-white text-sm font-semibold py-3 px-4 shadow-[0_2px_4px_rgba(15,92,77,0.25),0_10px_20px_-10px_rgba(15,92,77,0.5)] cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sending request...
                      </>
                    ) : (
                      <>
                        <span>
                          {isAuthenticated
                            ? "Send order request"
                            : "Sign in to send request"}
                        </span>
                        <ArrowRight className="w-4 h-4 icon-nudge" />
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
