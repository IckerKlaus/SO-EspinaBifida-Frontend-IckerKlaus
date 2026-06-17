import { useEffect, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { XCircle } from "lucide-react";
import { createAdjustment, listAdjustments } from "@api/payments";
import type {
  AdjustmentResponse,
  PaymentListRow,
} from "@schemas/payments";

interface Props {
  payment: PaymentListRow;
  onClose: () => void;
  onAdjusted: () => void;
}

export default function AdjustmentModal({ payment, onClose, onAdjusted }: Props) {
  const [monto, setMonto] = useState("");
  const [just, setJust] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ajustes, setAjustes] = useState<AdjustmentResponse[]>([]);

  async function load() {
    try {
      const list = await listAdjustments(payment.id_pago);
      setAjustes(list);
    } catch {
      setAjustes([]);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payment.id_pago]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const m = Number(monto || "0");
    if (!isFinite(m) || m === 0) {
      setErr("El monto del ajuste debe ser distinto de cero.");
      return;
    }
    if (just.trim().length < 5) {
      setErr("La justificación debe tener al menos 5 caracteres.");
      return;
    }
    setBusy(true);
    try {
      await createAdjustment(payment.id_pago, { monto_ajuste: monto, justificacion: just.trim() });
      setMonto("");
      setJust("");
      await load();
      onAdjusted();
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudo registrar el ajuste."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-semibold">Ajuste al pago #{payment.id_pago}</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-700" aria-label="Cerrar">
            <XCircle size={22} />
          </button>
        </div>

        <div className="px-6 py-4">
          <div className="text-sm text-slate-600 mb-3">
            <div>
              <strong>Beneficiario:</strong> {payment.nombres_completos} (folio {payment.folio})
            </div>
            <div>
              <strong>Concepto:</strong> {payment.concepto}
            </div>
            <div>
              <strong>Monto original:</strong> ${Number(payment.monto).toFixed(2)} — ajuste total
              actual: ${Number(payment.ajuste_total).toFixed(2)} — efectivo final: $
              {Number(payment.monto_efectivo_final).toFixed(2)}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Monto del ajuste (MXN)</label>
              <input
                type="number"
                step="0.01"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                placeholder="Positivo = incremento, negativo = devolución"
                className="w-full border rounded-lg px-3 py-2 mt-1"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Justificación</label>
              <textarea
                value={just}
                onChange={(e) => setJust(e.target.value)}
                rows={3}
                className="w-full border rounded-lg px-3 py-2 mt-1"
                placeholder="Motivo del ajuste (mínimo 5 caracteres)."
                required
              />
            </div>
            {err && <div className="text-rose-600 bg-rose-50 rounded-lg px-3 py-2 text-sm">{err}</div>}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300"
                disabled={busy}
              >
                Cerrar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-aebnl-primary text-white font-semibold disabled:opacity-60"
                disabled={busy}
              >
                {busy ? "Aplicando…" : "Registrar ajuste"}
              </button>
            </div>
          </form>

          <h4 className="mt-6 mb-2 font-semibold text-sm text-slate-700">Historial de ajustes</h4>
          {ajustes.length === 0 ? (
            <div className="text-sm text-slate-500 italic">Sin ajustes previos.</div>
          ) : (
            <ul className="space-y-2">
              {ajustes.map((a) => (
                <li key={a.id_ajuste} className="bg-slate-50 rounded-lg px-3 py-2 text-sm">
                  <div className="flex justify-between">
                    <span
                      className={
                        Number(a.monto_ajuste) < 0
                          ? "font-semibold text-rose-700"
                          : "font-semibold text-emerald-700"
                      }
                    >
                      {Number(a.monto_ajuste) > 0 ? "+" : ""}
                      ${Number(a.monto_ajuste).toFixed(2)}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(a.fecha_creacion).toLocaleString("es-MX")}
                    </span>
                  </div>
                  <div className="text-slate-700 mt-1">{a.justificacion}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
