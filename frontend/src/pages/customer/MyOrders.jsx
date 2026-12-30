import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Ban,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { cancelOrder, getMyOrders } from "../../api/reservations";
import { getTypeBadgeClass } from "../../components/MedicineSelect";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import Toast from "../../components/Toast";
import { formatRelativeTime } from "../../utils/formatTime";
import { getGoogleMapsDirectionsUrl, getTelHref } from "../../utils/links";

const FILTER_TABS = [
  { id: "", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "accepted", label: "Accepted" },
  { id: "collected", label: "Collected" },
  { id: "rejected", label: "Rejected" },
  { id: "cancelled", label: "Cancelled" },
];

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null);

  const loadOrders = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await getMyOrders(statusFilter);
        setOrders(data);
      } catch (err) {
        if (!silent) {
          setToast({ type: "error", message: err.message || "Could not load orders." });
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter]
  );

  useEffect(() => {
    loadOrders(false);
    const interval = setInterval(() => loadOrders(true), 20000);
    return () => clearInterval(interval);
  }, [loadOrders]);

  const handleCancel = async (orderId) => {
    setCancellingId(orderId);
    try {
      const updated = await cancelOrder(orderId);
      setOrders((prev) =>
        statusFilter ? prev.filter((o) => o.id !== orderId) : prev.map((o) => (o.id === orderId ? updated : o))
      );
      setToast({ type: "info", message: `Order #${orderId} cancelled.` });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Could not cancel order." });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <header className="animate-enter flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage border border-sage-strong px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-pine">
            <ShoppingBag className="w-3 h-3" />
            Live Status · Auto-updates
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            My Order Requests
          </h1>
          <p className="text-sm text-muted">
            When a chemist accepts, your medicines are held aside until you pick them up.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadOrders(true)}
          disabled={refreshing}
          className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface hover:bg-skybrand-soft hover:border-skybrand-border hover:text-skybrand px-3.5 py-2 text-xs font-semibold text-ink cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </header>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-1.5 animate-enter-delayed">
        {FILTER_TABS.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id || "all"}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`btn-tactile rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                active
                  ? "bg-pine border-pine text-white shadow-sm"
                  : "bg-surface border-line text-muted hover:text-ink hover:bg-sage/60"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="rounded-2xl bg-surface border border-line p-12 flex flex-col items-center gap-2 text-muted">
          <Loader2 className="w-6 h-6 animate-spin text-pine" />
          <p className="text-xs font-medium">Loading your order requests...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="animate-pop rounded-2xl bg-surface border border-dashed border-line p-12 text-center space-y-3">
          <p className="text-base font-bold text-ink">No order requests here yet</p>
          <p className="text-xs text-muted">
            Search nearby pharmacies and add medicines to send your first request.
          </p>
          <Link
            to="/"
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-pine hover:bg-pine-hover text-white text-xs font-semibold px-4 py-2.5"
          >
            Explore nearby stores
          </Link>
        </div>
      ) : (
        <div className="space-y-4 animate-enter-delayed">
          {orders.map((order) => {
            const telHref = getTelHref(order.shop.phone);
            const dirUrl = getGoogleMapsDirectionsUrl(
              order.shop.latitude,
              order.shop.longitude
            );
            return (
              <article
                key={order.id}
                className="card-interactive rounded-2xl bg-surface border border-line p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted">
                        #{order.id}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <h2 className="text-lg font-bold text-ink">
                      {order.shop.name}
                    </h2>
                    {order.shop.address && (
                      <p className="text-xs text-muted flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-skybrand shrink-0" />
                        {order.shop.address}
                      </p>
                    )}
                  </div>

                  <span className="text-[11px] font-mono text-muted">
                    Placed {formatRelativeTime(order.created_at)}
                  </span>
                </div>

                <ul className="grid sm:grid-cols-2 gap-2">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-canvas/70 border border-line/80 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink truncate">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-mono text-muted">
                            {item.strength}
                          </span>
                          <span
                            className={`rounded-full border px-1.5 py-0.2 text-[9px] font-semibold uppercase ${getTypeBadgeClass(
                              item.medicine_type
                            )}`}
                          >
                            {item.medicine_type}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-pine shrink-0">
                        ×{item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {telHref && (
                      <a
                        href={telHref}
                        className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-line bg-white hover:bg-canvas text-xs font-semibold text-ink px-3 py-1.5"
                      >
                        <Phone className="w-3.5 h-3.5 text-muted" />
                        Call store
                      </a>
                    )}
                    <a
                      href={dirUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-skybrand-soft border border-skybrand-border hover:bg-skybrand hover:text-white text-skybrand text-xs font-semibold px-3 py-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5 icon-hop" />
                      Directions
                    </a>
                  </div>

                  {order.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleCancel(order.id)}
                      disabled={cancellingId === order.id}
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-coral-border bg-coral-soft hover:bg-coral hover:text-white text-coral text-xs font-semibold px-3 py-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {cancellingId === order.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Ban className="w-3.5 h-3.5" />
                      )}
                      Cancel request
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
