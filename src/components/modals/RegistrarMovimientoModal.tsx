import { useMemo, useState } from "react";
import { stockInsuficiente } from "@lib/inventoryStock";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { XCircle } from "lucide-react";
import { createMovimiento } from "@api/inventory";
import {
  TIPO_MOVIMIENTO,
  TIPO_MOVIMIENTO_LABEL,
  type InventoryItem,
  type MovimientoCreatePayload,
  type MovimientoResponse,
  type TipoMovimiento,
} from "@schemas/inventory";

interface Props {
  items: InventoryItem[];
  onClose: () => void;
  onCreated: (m: MovimientoResponse) => void;
}

export default function RegistrarMovimientoModal({ items, onClose, onCreated }: Props) {
  const [tipo, setTipo] = useState<TipoMovimiento>("ENTRADA");
  const [idArticulo, setIdArticulo] = useState<string>("");
  const [cantidad, setCantidad] = useState<string>("");
  const [observaciones, setObservaciones] = useState<string>("");
  const [busqueda, setBusqueda] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (!busqueda.trim()) return items;
    const q = busqueda.toLowerCase();
    return items.filter(
      (it) =>
        it.descripcion.toLowerCase().includes(q) ||
        it.clave_articulo.toLowerCase().includes(q),
    );
  }, [items, busqueda]);

  const selectedItem = useMemo(
    () => items.find((it) => String(it.id_articulo) === idArticulo) ?? null,
    [items, idArticulo],
  );

  const cantNum = Number(cantidad);
  const cantidadValida = Number.isInteger(cantNum) && cantNum > 0;
  const stockError =
    tipo === "SALIDA" && selectedItem && cantidadValida
      ? stockInsuficiente(selectedItem.cantidad_inventario, cantNum)
      : null;
  const stockPosterior =
    tipo === "SALIDA" && selectedItem && cantidadValida
      ? selectedItem.cantidad_inventario - cantNum
      : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    if (!idArticulo) {
      setErr("Selecciona un artículo.");
      return;
    }
    if (!cantidadValida) {
      setErr("La cantidad debe ser un número entero mayor a 0.");
      return;
    }

    if (tipo === "SALIDA" && selectedItem) {
      const insuficiente = stockInsuficiente(selectedItem.cantidad_inventario, cantNum);
      if (insuficiente) {
        setErr(insuficiente);
        return;
      }
    }

    const payload: MovimientoCreatePayload = {
      id_articulo: Number(idArticulo),
      tipo_movimiento: tipo,
      cantidad: cantNum,
      observaciones: observaciones.trim() || null,
    };

    setBusy(true);
    try {
      const m = await createMovimiento(payload);
      onCreated(m);
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudo registrar el movimiento."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-semibold">Registrar Movimiento de Inventario</h3>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700"
            aria-label="Cerrar"
          >
            <XCircle size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {/* Tipo de movimiento */}
          <div>
            <label className="text-xs font-medium text-slate-600">Tipo de movimiento</label>
            <div className="flex gap-3 mt-2">
              {TIPO_MOVIMIENTO.map((t) => (
                <label
                  key={t}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 cursor-pointer transition-all text-sm font-semibold ${
                    tipo === t
                      ? t === "ENTRADA"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-rose-500 bg-rose-50 text-rose-700"
                      : "border-slate-200 text-slate-500 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="tipo"
                    value={t}
                    checked={tipo === t}
                    onChange={() => setTipo(t)}
                    className="sr-only"
                  />
                  {t === "ENTRADA" ? "↓" : "↑"} {TIPO_MOVIMIENTO_LABEL[t]}
                </label>
              ))}
            </div>
          </div>

          {/* Artículo */}
          <div>
            <label className="text-xs font-medium text-slate-600">Artículo</label>
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1 text-sm"
              placeholder="Buscar por clave o descripción..."
            />
            <select
              value={idArticulo}
              onChange={(e) => setIdArticulo(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              size={5}
              required
            >
              <option value="">— Seleccionar artículo —</option>
              {filteredItems.map((it) => (
                <option key={it.id_articulo} value={it.id_articulo}>
                  [{it.clave_articulo}] {it.descripcion} (Stock: {it.cantidad_inventario})
                </option>
              ))}
            </select>
          </div>

          {/* Selected item info */}
          {selectedItem && (
            <div className="bg-slate-50 rounded-lg px-4 py-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Artículo seleccionado:</span>
                <span className="font-semibold">{selectedItem.descripcion}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Stock actual:</span>
                <span className="font-semibold">{selectedItem.cantidad_inventario} {selectedItem.unidad_abreviatura ?? ""}</span>
              </div>
              {tipo === "SALIDA" && selectedItem.cantidad_inventario <= 0 && (
                <p className="text-rose-600 text-xs mt-2">
                  No hay existencias disponibles para registrar una salida.
                </p>
              )}
              {stockPosterior != null && (
                <div className="flex justify-between mt-1">
                  <span className="text-slate-600">Stock después del movimiento:</span>
                  <span
                    className={`font-semibold ${
                      stockPosterior < 0 ? "text-rose-600" : "text-slate-800"
                    }`}
                  >
                    {stockPosterior} {selectedItem.unidad_abreviatura ?? ""}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Cantidad */}
          <div>
            <label className="text-xs font-medium text-slate-600">Cantidad</label>
            <input
              type="number"
              min="1"
              max={
                tipo === "SALIDA" && selectedItem
                  ? selectedItem.cantidad_inventario
                  : undefined
              }
              step="1"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              placeholder="Cantidad del movimiento"
              required
            />
          </div>

          {/* Observaciones */}
          <div>
            <label className="text-xs font-medium text-slate-600">Observaciones (opcional)</label>
            <textarea
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              rows={2}
              placeholder="Notas adicionales..."
            />
          </div>

          {(err || stockError) && (
            <div className="text-rose-600 bg-rose-50 rounded-lg px-3 py-2 text-sm">
              {err ?? stockError}
            </div>
          )}

          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700"
              disabled={busy}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-aebnl-primary text-white font-semibold disabled:opacity-60"
              disabled={busy || stockError != null}
            >
              {busy ? "Registrando…" : "Registrar movimiento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
