import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  Clock,
  Loader2,
  Minus,
  Package,
  Plus,
  Save,
  Search,
  Store,
  Trash2,
  X,
} from "lucide-react";
import {
  addInventoryItem,
  deleteInventoryItem,
  getMyInventory,
  updateInventoryItem,
} from "../../api/inventory";
import { createMedicine, MEDICINE_TYPES } from "../../api/medicines";
import MedicineSelect, { getTypeBadgeClass } from "../../components/MedicineSelect";
import Toast from "../../components/Toast";

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState({}); // { [itemId]: number }
  const [loading, setLoading] = useState(true);
  const [needsShop, setNeedsShop] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Add Medicine modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("pick"); // "pick" | "custom"
  const [selectedMed, setSelectedMed] = useState(null);
  const [initialQty, setInitialQty] = useState(10);
  const [addingItem, setAddingItem] = useState(false);

  // Custom unlisted medicine form
  const [customName, setCustomName] = useState("");
  const [customStrength, setCustomStrength] = useState("");
  const [customType, setCustomType] = useState("tablet");
  const [creatingMed, setCreatingMed] = useState(false);

  const [toast, setToast] = useState(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMyInventory();
      setItems(data);
      const nextDrafts = {};
      data.forEach((item) => {
        nextDrafts[item.id] = item.stock_quantity;
      });
      setDrafts(nextDrafts);
      setNeedsShop(false);
    } catch (err) {
      if (err.status === 404) {
        setNeedsShop(true);
      } else {
        setToast({ type: "error", message: err.message || "Could not load inventory." });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const stats = useMemo(() => {
    const totalSkus = items.length;
    const totalShelf = items.reduce((acc, i) => acc + i.stock_quantity, 0);
    const totalReserved = items.reduce((acc, i) => acc + i.reserved_quantity, 0);
    const lowOrOut = items.filter((i) => i.available_quantity <= 5).length;
    return { totalSkus, totalShelf, totalReserved, lowOrOut };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.medicine.name.toLowerCase().includes(q) ||
        i.medicine.strength.toLowerCase().includes(q) ||
        i.medicine.medicine_type.toLowerCase().includes(q)
    );
  }, [items, filterText]);

  const setDraftQty = (itemId, rawVal, minAllowed) => {
    const parsed = Number(rawVal);
    const next = Number.isNaN(parsed) ? minAllowed : Math.max(minAllowed, Math.floor(parsed));
    setDrafts((prev) => ({ ...prev, [itemId]: next }));
  };

  const handleSaveStock = async (item) => {
    const nextQty = drafts[item.id];
    setSavingId(item.id);
    try {
      const updated = await updateInventoryItem(item.id, nextQty);
      setItems((prev) => prev.map((row) => (row.id === item.id ? updated : row)));
      setDrafts((prev) => ({ ...prev, [item.id]: updated.stock_quantity }));
      setToast({
        type: "success",
        message: `Updated ${item.medicine.name} shelf stock to ${updated.stock_quantity}.`,
      });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Could not update stock." });
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (item) => {
    setDeletingId(item.id);
    try {
      await deleteInventoryItem(item.id);
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      setToast({
        type: "info",
        message: `Removed ${item.medicine.name} from your inventory.`,
      });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Could not remove item." });
    } finally {
      setDeletingId(null);
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalMode("pick");
    setSelectedMed(null);
    setInitialQty(10);
    setCustomName("");
    setCustomStrength("");
    setCustomType("tablet");
  };

  const handleAddToStock = async (e) => {
    e.preventDefault();
    if (!selectedMed) return;
    setAddingItem(true);
    try {
      const created = await addInventoryItem({
        medicine_id: selectedMed.id,
        stock_quantity: Math.max(0, Math.floor(Number(initialQty) || 0)),
      });
      setItems((prev) =>
        [...prev, created].sort((a, b) =>
          a.medicine.name.localeCompare(b.medicine.name)
        )
      );
      setDrafts((prev) => ({ ...prev, [created.id]: created.stock_quantity }));
      setToast({
        type: "success",
        message: `Added ${created.medicine.name} (${created.stock_quantity} on shelf).`,
      });
      closeModal();
    } catch (err) {
      setToast({ type: "error", message: err.message || "Could not add medicine." });
    } finally {
      setAddingItem(false);
    }
  };

  const handleCreateCustomMedicine = async (e) => {
    e.preventDefault();
    setCreatingMed(true);
    try {
      const createdMed = await createMedicine({
        name: customName.trim(),
        strength: customStrength.trim(),
        medicine_type: customType,
      });
      setSelectedMed(createdMed);
      setModalMode("pick");
      setToast({
        type: "success",
        message: `Added "${createdMed.name} ${createdMed.strength}" to the catalog! Now set its stock.`,
      });
    } catch (err) {
      setToast({ type: "error", message: err.message || "Could not create medicine." });
    } finally {
      setCreatingMed(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted">
        <Loader2 className="w-6 h-6 animate-spin text-pine" />
        <p className="text-sm font-medium">Loading your inventory...</p>
      </div>
    );
  }

  if (needsShop) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16">
        <div className="animate-pop bg-surface border border-line rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-coral-soft border border-coral-border text-coral inline-flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-ink">Set up your shop first</h1>
            <p className="text-sm text-muted">
              Create your shop profile and pin its location before adding medicines to stock.
            </p>
          </div>
          <Link
            to="/chemist/shop"
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-pine hover:bg-pine-hover text-white text-sm font-semibold px-5 py-2.5"
          >
            <Store className="w-4 h-4 icon-hop" />
            Set up shop profile
          </Link>
        </div>
      </main>
    );
  }

  const statCards = [
    {
      label: "Medicines Listed",
      value: stats.totalSkus,
      icon: Package,
      wrap: "bg-surface border-line",
      iconWrap: "bg-canvas border border-line text-ink",
      num: "text-ink",
    },
    {
      label: "Units On Shelf",
      value: stats.totalShelf,
      icon: Boxes,
      wrap: "bg-surface border-line",
      iconWrap: "bg-sage border border-sage-strong text-pine",
      num: "text-ink",
    },
    {
      label: "Reserved Holds",
      value: stats.totalReserved,
      icon: Clock,
      wrap: "bg-surface border-line",
      iconWrap: stats.totalReserved > 0 ? "bg-amberbrand-soft border border-amberbrand-border text-[#8a5b08]" : "bg-canvas border border-line text-muted",
      num: stats.totalReserved > 0 ? "text-[#8a5b08]" : "text-ink",
    },
    {
      label: "Low / Out (≤5)",
      value: stats.lowOrOut,
      icon: AlertTriangle,
      wrap: "bg-surface border-line",
      iconWrap: stats.lowOrOut > 0 ? "bg-coral-soft border border-coral-border text-coral" : "bg-canvas border border-line text-muted",
      num: stats.lowOrOut > 0 ? "text-coral" : "text-ink",
    },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <header className="animate-enter flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage border border-sage-strong px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-pine">
            <Package className="w-3 h-3" />
            Live Shelf Stock
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            Inventory
          </h1>
          <p className="text-sm text-muted">
            Shelf stock stays intact on accept — customers see{" "}
            <span className="font-semibold text-ink">Available = On Shelf − Reserved</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-pine hover:bg-pine-hover text-white text-sm font-semibold px-4 py-2.5 shadow-[0_2px_4px_rgba(15,92,77,0.25),0_10px_20px_-10px_rgba(15,92,77,0.5)] cursor-pointer"
        >
          <Plus className="w-4 h-4 icon-hop" />
          Add medicine
        </button>
      </header>

      {/* 4-Color Stat Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 animate-enter-delayed">
        {statCards.map(({ label, value, icon: Icon, wrap, iconWrap, num }) => (
          <div
            key={label}
            className={`card-interactive rounded-2xl border p-4 flex items-center gap-3.5 ${wrap}`}
          >
            <span className={`w-10 h-10 rounded-xl shrink-0 inline-flex items-center justify-center shadow-sm ${iconWrap}`}>
              <Icon className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <p className={`text-2xl font-extrabold tracking-tight tabular-nums leading-none ${num}`}>
                {value}
              </p>
              <p className="text-[11px] font-semibold text-muted mt-1 truncate">
                {label}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Filter + Table */}
      <section className="animate-enter-delayed bg-surface border border-line rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(22,27,24,0.04)]">
        <div className="p-4 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter your inventory..."
              className="w-full rounded-xl border border-line bg-canvas/55 pl-10 pr-3.5 py-2 text-sm text-ink placeholder:text-muted/65 outline-none transition-all duration-150 focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12"
            />
          </div>
          <span className="text-xs font-mono text-muted">
            {filteredItems.length} of {items.length} shown
          </span>
        </div>

        {filteredItems.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-ink">No inventory items match.</p>
            <p className="text-xs text-muted">
              Try clearing your filter or add a new medicine to your shelf.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-canvas/70 border-b border-line font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                  <th className="py-3 px-4">Medicine</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">On Shelf</th>
                  <th className="py-3 px-4">Reserved</th>
                  <th className="py-3 px-4">Available</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredItems.map((item) => {
                  const draft = drafts[item.id] ?? item.stock_quantity;
                  const dirty = draft !== item.stock_quantity;
                  const avail = item.available_quantity;
                  const isSaving = savingId === item.id;
                  const isDeleting = deletingId === item.id;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-sage/25 transition-colors duration-150"
                    >
                      <td className="py-3.5 px-4">
                        <p className="text-sm font-bold text-ink leading-tight">
                          {item.medicine.name}
                        </p>
                        <p className="text-xs font-mono text-muted mt-0.5">
                          {item.medicine.strength}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${getTypeBadgeClass(
                            item.medicine.medicine_type
                          )}`}
                        >
                          {item.medicine.medicine_type}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1 rounded-xl bg-canvas border border-line p-1">
                          <button
                            type="button"
                            onClick={() =>
                              setDraftQty(item.id, draft - 1, item.reserved_quantity)
                            }
                            disabled={draft <= item.reserved_quantity}
                            aria-label="Decrease stock"
                            className="btn-tactile w-7 h-7 rounded-lg bg-white border border-line inline-flex items-center justify-center text-ink hover:bg-coral-soft hover:border-coral-border hover:text-coral disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            min={item.reserved_quantity}
                            value={draft}
                            onChange={(e) =>
                              setDraftQty(item.id, e.target.value, item.reserved_quantity)
                            }
                            className="w-14 text-center text-sm font-mono font-semibold text-ink bg-transparent outline-none tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraftQty(item.id, draft + 1, item.reserved_quantity)
                            }
                            aria-label="Increase stock"
                            className="btn-tactile w-7 h-7 rounded-lg bg-white border border-line inline-flex items-center justify-center text-ink hover:bg-sage hover:border-sage-strong hover:text-pine cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {item.reserved_quantity > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amberbrand-soft border border-amberbrand-border px-2.5 py-0.5 text-xs font-mono font-semibold text-[#8a5b08] tabular-nums">
                            <Clock className="w-3 h-3" />
                            {item.reserved_quantity}
                          </span>
                        ) : (
                          <span className="text-xs font-mono text-muted tabular-nums">
                            0
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-mono font-bold tabular-nums ${
                            avail === 0
                              ? "bg-coral-soft border-coral-border text-coral"
                              : avail <= 5
                                ? "bg-amberbrand-soft border-amberbrand-border text-[#8a5b08]"
                                : "bg-sage border-sage-strong text-pine"
                          }`}
                        >
                          {avail === 0 ? "Out of stock" : `${avail} ready`}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveStock(item)}
                            disabled={!dirty || isSaving}
                            className={`btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                              dirty
                                ? "bg-pine hover:bg-pine-hover text-white shadow-sm"
                                : "bg-canvas border border-line text-muted opacity-50 cursor-not-allowed"
                            }`}
                          >
                            {isSaving ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5 icon-hop" />
                            )}
                            Save
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            disabled={item.reserved_quantity > 0 || isDeleting}
                            title={
                              item.reserved_quantity > 0
                                ? "Cannot delete while units are reserved by accepted orders"
                                : "Remove from inventory"
                            }
                            className="btn-tactile p-1.5 rounded-lg border border-line bg-white text-muted hover:bg-coral-soft hover:border-coral-border hover:text-coral disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add Medicine Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[2px]"
          onClick={closeModal}
        >
          <div
            className="animate-pop w-full max-w-lg rounded-2xl bg-surface border border-line shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  {modalMode === "pick"
                    ? "Add medicine to inventory"
                    : "Create custom medicine"}
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  {modalMode === "pick"
                    ? "Pick from the catalog or add a new unlisted medicine."
                    : "Added globally so customers can search it by name right away."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="btn-tactile p-1.5 rounded-lg text-muted hover:text-ink hover:bg-canvas cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMode === "pick" ? (
              <form onSubmit={handleAddToStock} className="space-y-4">
                <MedicineSelect
                  selected={selectedMed}
                  onSelect={(med) => setSelectedMed(med)}
                  excludeIds={items.map((i) => i.medicine_id)}
                  onRequestCustom={(prefill) => {
                    setCustomName(prefill);
                    setModalMode("custom");
                  }}
                />

                {selectedMed && (
                  <div className="animate-pop rounded-xl bg-sage border border-sage-strong p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono uppercase tracking-wider text-pine">
                        Selected
                      </p>
                      <p className="text-sm font-bold text-ink">
                        {selectedMed.name} · {selectedMed.strength} (
                        {selectedMed.medicine_type})
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label htmlFor="init-qty" className="text-xs font-semibold text-ink">
                        Qty:
                      </label>
                      <input
                        id="init-qty"
                        type="number"
                        min={0}
                        value={initialQty}
                        onChange={(e) => setInitialQty(e.target.value)}
                        className="w-20 rounded-lg border border-sage-strong bg-white px-2.5 py-1.5 text-sm font-mono font-semibold text-ink outline-none focus:border-pine"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="btn-tactile rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!selectedMed || addingItem}
                    className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-pine hover:bg-pine-hover text-white px-4 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {addingItem ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5 icon-hop" />
                    )}
                    Add to stock
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCreateCustomMedicine} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="c-name" className="block text-xs font-semibold text-ink">
                    Medicine name
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={200}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Vitamin B12 Forte"
                    className="w-full rounded-xl border border-line bg-canvas/55 px-3.5 py-2.5 text-sm outline-none focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="c-strength" className="block text-xs font-semibold text-ink">
                      Strength
                    </label>
                    <input
                      id="c-strength"
                      type="text"
                      required
                      maxLength={80}
                      value={customStrength}
                      onChange={(e) => setCustomStrength(e.target.value)}
                      placeholder="e.g. 500mcg / 100ml"
                      className="w-full rounded-xl border border-line bg-canvas/55 px-3.5 py-2.5 text-sm outline-none focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="c-type" className="block text-xs font-semibold text-ink">
                      Type
                    </label>
                    <select
                      id="c-type"
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas/55 px-3 py-2.5 text-sm capitalize outline-none focus:border-pine focus:bg-white focus:ring-3 focus:ring-pine/12"
                    >
                      {MEDICINE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode("pick")}
                    className="btn-tactile inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-muted hover:text-ink cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to search
                  </button>
                  <button
                    type="submit"
                    disabled={creatingMed}
                    className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-pine hover:bg-pine-hover text-white px-4 py-2 text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {creatingMed ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5 icon-hop" />
                    )}
                    Save to catalog
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
