import { useCallback, useEffect, useMemo, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { Package, Plus } from "lucide-react";
import StatsCard from "@components/StatsCard";
import RegistrarMovimientoModal from "@components/modals/RegistrarMovimientoModal";
import { listInventoryItems } from "@api/inventory";
import { stockLevel } from "@lib/inventoryStock";
import type { InventoryItem } from "@schemas/inventory";

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await listInventoryItems();
      setItems(res.items);
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudo cargar el inventario."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await listInventoryItems();
        if (cancelled) return;
        setItems(res.items);
        setErr(null);
      } catch (e) {
        if (cancelled) return;
        setErr(getUserFriendlyErrorMessage(e, "No se pudo cargar el inventario."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const stockCounts = useMemo(() => {
    let sinStockOCritico = 0;
    let bajo = 0;
    let adecuado = 0;
    for (const it of items) {
      const lv = stockLevel(it.cantidad_inventario);
      if (lv === "negativo" || lv === "cero") sinStockOCritico += 1;
      else if (lv === "bajo") bajo += 1;
      else adecuado += 1;
    }
    return { sinStockOCritico, bajo, adecuado };
  }, [items]);

  function stockBadge(qty: number) {
    const lv = stockLevel(qty);
    if (lv === "negativo") return <span className="badge badge-critico">{qty}</span>;
    if (lv === "cero") return <span className="badge badge-inactiva">{qty}</span>;
    if (lv === "bajo") return <span className="badge badge-por-vencer">{qty}</span>;
    return <span className="badge badge-confirmada">{qty}</span>;
  }

  return (
    <div className="w-full">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatsCard label="Tipos de artículo" value={loading ? "—" : items.length} accentColor="border-l-aebnl-primary" />
        <StatsCard
          label="Sin stock"
          value={loading ? "—" : stockCounts.sinStockOCritico}
          accentColor="border-l-aebnl-danger"
        />
        <StatsCard
          label="Stock bajo (1–5 u.)"
          value={loading ? "—" : stockCounts.bajo}
          accentColor="border-l-aebnl-warning"
        />
        <StatsCard
          label="Stock adecuado (>5 u.)"
          value={loading ? "—" : stockCounts.adecuado}
          accentColor="border-l-aebnl-success"
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2.5 mb-5">
        <button
          className="btn-primary !py-2.5 !px-[18px] !text-[13px] ml-auto"
          onClick={() => setShowModal(true)}
        >
          <Plus size={14} /> Registrar Movimiento
        </button>
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-header">
          <span className="card-title inline-flex items-center gap-2">
            <Package size={18} /> Inventario — {loading ? "…" : items.length} artículos
          </span>
        </div>

        {err && (
          <div className="px-5 py-3 text-rose-600 bg-rose-50 text-sm">{err}</div>
        )}

        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="table-header">Clave</th>
              <th className="table-header">Artículo</th>
              <th className="table-header">Unidad</th>
              <th className="table-header">Stock</th>
              <th className="table-header">Cuota Recup.</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="table-cell text-center text-aebnl-text-muted">
                  Cargando inventario…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="table-cell text-center text-aebnl-text-muted">
                  Sin artículos en inventario.
                </td>
              </tr>
            ) : (
              items.map((it) => (
                <tr key={it.id_articulo} className="hover:bg-aebnl-bg/50 transition-colors">
                  <td className="table-cell font-mono text-xs">{it.clave_articulo}</td>
                  <td className="table-cell">{it.descripcion}</td>
                  <td className="table-cell text-xs text-aebnl-text-muted">{it.unidad_abreviatura ?? "—"}</td>
                  <td className="table-cell">{stockBadge(it.cantidad_inventario)}</td>
                  <td className="table-cell">
                    {it.cuota_recuperacion_a != null
                      ? `$${Number(it.cuota_recuperacion_a).toFixed(2)}`
                      : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <RegistrarMovimientoModal
          items={items}
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false);
            fetchItems();
          }}
        />
      )}
    </div>
  );
}
