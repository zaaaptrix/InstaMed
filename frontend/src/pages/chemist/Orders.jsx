import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardList,
  Loader2,
  Mail,
  PackageCheck,
  Phone,
  RefreshCw,
  Store,
  UserX,
  XCircle,
} from "lucide-react";
import {
  acceptOrder,
  collectOrder,
  getShopOrders,
  markNoShowOrder,
  rejectOrder,
} from "../../api/reservations";
import { getTypeBadgeClass } from "../../components/MedicineSelect";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import Toast from "../../components/Toast";
import { formatRelativeTime } from "../../utils/formatTime";
import { getTelHref } from "../../utils/links";

const FILTER_TABS = [
  { id: "", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "accepted", label: "Accepted" },
  { id: "collected", label: "Collected" },
  { id: "rejected", label: "Rejected" },
  { id: "no_show", label: "No-show" },
];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [needsShop, setNeedsShop] = useState(false);
  const [busyKey, setBusyKey] = useState(""); // `${id}:${action}`
  const [lastSynced, setLastSynced] = useState(null);
  const [toast, setToast] = useState(null);

  const loadOrders = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await getShopOrders(statusFilter);
        setOrders(data);
        setNeedsShop(false);
        setLastSynced(new Date().toISOString());
      } catch (err) {
        if (err.status === 404) {
          setNeedsShop(true);
        } else if (!silent) {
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
    const interval = setInterval(() => loadOrders(true), 15000);
    return () => clearInterval(interval);
  }, [loadOrders]);

  const runAction = async (orderId, action, fn, successMsg) => {
    const key = `${orderId}:${action}`;
    setBusyKey(key);
    try {
      const updated = await fn(orderId);
      setOrders((prev) =>
        statusFilter ? prev.filter((o) => o.id !== orderId) : prev.map((o) => (o.id === orderId ? updated : o))
      );
      setToast({ type: "success", message: successMsg });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Action failed." });
    } finally {
      setBusyKey("");
    }
  };

  if (needsShop) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16">
        <div className="animate-pop bg-surface border border-line rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-coral-soft border border-coral-border text-coral inline-flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-ink">Set up your shop first</h1>
          <p className="text-sm text-muted">
            Create your shop profile before receiving customer order requests.
          </p>
          <Link
            to="/chemist/shop"
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-pine text-white text-sm font-semibold px-5 py-2.5"
          >
            Set up shop profile
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <header className="animate-enter flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas border border-line px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            <ClipboardList className="w-3 h-3" />
            Auto-syncs every 15s
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            Incoming Orders
          </h1>
          <p className="text-sm text-muted">
            Accepting holds stock aside from customers; physical shelf stock updates on{" "}
            <strong className="text-ink">Mark Collected</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {lastSynced && (
            <span className="hidden sm:inline text-[11px] font-mono text-muted">
              Synced {formatRelativeTime(lastSynced)}
            </span>
          )}
          <button
            type="button"
            onClick={() => loadOrders(true)}
            disabled={refreshing}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface hover:bg-skybrand-soft hover:border-skybrand-border hover:text-skybrand px-3.5 py-2 text-xs font-semibold text-ink cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </header>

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
          <p className="text-xs font-medium">Checking incoming orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="animate-pop rounded-2xl bg-surface border border-dashed border-line p-12 text-center space-y-2">
          <p className="text-base font-bold text-ink">No orders in this view</p>
          <p className="text-xs text-muted">
            New customer requests will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4 animate-enter-delayed">
          {orders.map((order) => {
            const telHref = getTelHref(order.customer.phone);
            const busy = busyKey.startsWith(`${order.id}:`);

            return (
              <article
                key={order.id}
                className="card-interactive rounded-2xl bg-surface border border-line p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted">#{order.id}</span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <h2 className="text-lg font-bold text-ink">
                      {order.customer.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-skybrand" />
                        {order.customer.email}
                      </span>
                      {telHref && (
                        <a
                          href={telHref}
                          className="inline-flex items-center gap-1 text-pine font-semibold hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          {order.customer.phone}
                        </a>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-muted">
                    {formatRelativeTime(order.created_at)}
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

                {order.status === "pending" && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          order.id,
                          "reject",
                          rejectOrder,
                          `Order #${order.id} rejected.`
                        )
                      }
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-coral-border bg-coral-soft hover:bg-coral hover:text-white text-coral text-xs font-semibold px-4 py-2 cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5 icon-hop" />
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          order.id,
                          "accept",
                          acceptOrder,
                          `Order #${order.id} accepted! Stock reserved for pickup.`
                        )
                      }
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-pine hover:bg-pine-hover text-white text-xs font-semibold px-4 py-2 shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 icon-hop" />
                      Accept &amp; hold stock
                    </button>
                  </div>
                )}

                {order.status === "accepted" && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          order.id,
                          "no_show",
                          markNoShowOrder,
                          `Hold released for order #${order.id}. Shelf stock unchanged.`
                        )
                      }
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-amberbrand-border bg-amberbrand-soft hover:bg-amberbrand hover:text-white text-[#8a5b08] text-xs font-semibold px-4 py-2 cursor-pointer disabled:opacity-50"
                    >
                      <UserX className="w-3.5 h-3.5 icon-hop" />
                      Release hold (No-show)
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          order.id,
                          "collect",
                          collectOrder,
                          `Order #${order.id} collected! Shelf stock decremented.`
                        )
                      }
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-pine hover:bg-pine-hover text-white text-xs font-semibold px-4 py-2 shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      Mark Collected
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
