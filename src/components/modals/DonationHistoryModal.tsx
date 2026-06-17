import { useCallback, useEffect, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { Loader2, Plus, XCircle } from "lucide-react";
import { anularDonation, listDonationsByFund } from "@api/donations";
import type { DonationContribution } from "@schemas/donations";
import type { DonationFund } from "@schemas/payments";

interface Props {
  fund: DonationFund;
  onClose: () => void;
  /** Notifica al padre cuando cambió algo (para refrescar saldos). */
  onChanged: () => void;
  onAddDonation: () => void;
}

function fmtMoney(v: string | number): string {
  const n = Number(v ?? 0);
  return `$${(isFinite(n) ? n : 0).toFixed(2)}`;
}

function fmtDate(iso: string): string {
  try {
    return new Date(`${iso}T12:00:00`).toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function DonationHistoryModal({ fund, onClose, onChanged, onAddDonation }: Props) {
  const [items, setItems] = useState<DonationContribution[]>([]);
  const [totalAportado, setTotalAportado] = useState("0");
  const [saldoActual, setSaldoActual] = useState<string>(String(fund.saldo_actual));
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [anularTarget, setAnularTarget] = useState<number | null>(null);
  const [motivo, setMotivo] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await listDonationsByFund(fund.id_fondo);
      setItems(res.items);
      setTotalAportado(res.total_aportado);
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudo cargar el historial de donaciones."));
    } finally {
      setLoading(false);
    }
  }, [fund.id_fondo]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function confirmarAnular(id: number) {
    if (motivo.trim().length < 3) {
      setErr("Indica el motivo de la anulación.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const updated = await anularDonation(id, motivo.trim());
      if (updated.saldo_fondo_despues != null) {
        setSaldoActual(updated.saldo_fondo_despues);
      }
      setAnularTarget(null);
      setMotivo("");
      await refresh();
      onChanged();
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudo anular la donación."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <h3 className="text-lg font-semibold">Donaciones del fondo</h3>
            <p className="text-xs text-slate-500">{fund.nombre}</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700"
            aria-label="Cerrar"
          >
            <XCircle size={22} />
          </button>
        </div>

        <div className="px-6 py-3 border-b bg-slate-50 flex items-center justify-between text-sm">
          <div>
            <span className="text-slate-500">Saldo actual</span>{" "}
            <span className="font-semibold">{fmtMoney(saldoActual)}</span>
            <span className="text-slate-400"> · </span>
            <span className="text-slate-500">Total donado vigente</span>{" "}
            <span className="font-semibold">{fmtMoney(totalAportado)}</span>
          </div>
          <button type="button" className="btn-primary flex items-center gap-1 !py-1.5 !text-xs" onClick={onAddDonation}>
            <Plus size={13} /> Agregar
          </button>
        </div>

        <div className="px-6 py-4 space-y-2">
          {err && <div className="text-rose-600 bg-rose-50 rounded-lg px-3 py-2 text-sm">{err}</div>}
          {loading ? (
            <div className="flex items-center gap-2 text-slate-500 text-sm py-4">
              <Loader2 className="animate-spin" size={16} /> Cargando…
            </div>
          ) : items.length === 0 ? (
            <div className="text-sm text-slate-500 italic py-4">
              Este fondo aún no tiene donaciones registradas.
            </div>
          ) : (
            items.map((a) => (
              <div
                key={a.id_aportacion}
                className={
                  "border rounded-lg px-3 py-2 " +
                  (a.anulada ? "border-slate-200 bg-slate-50 opacity-70" : "border-slate-200")
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium text-sm">
                      {fmtMoney(a.monto)}
                      {a.anulada && (
                        <span className="ml-2 text-xs bg-rose-100 text-rose-700 rounded px-2 py-0.5">
                          Anulada
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {fmtDate(a.fecha_aportacion)}
                      {a.donante ? ` · ${a.donante}` : ""}
                    </div>
                    {a.observaciones && (
                      <div className="text-xs text-slate-500 mt-0.5">{a.observaciones}</div>
                    )}
                    {a.anulada && a.motivo_anulacion && (
                      <div className="text-xs text-rose-600 mt-0.5">
                        Motivo: {a.motivo_anulacion}
                      </div>
                    )}
                  </div>
                  {!a.anulada && anularTarget !== a.id_aportacion && (
                    <button
                      type="button"
                      className="text-xs underline text-rose-600 shrink-0"
                      onClick={() => {
                        setAnularTarget(a.id_aportacion);
                        setMotivo("");
                        setErr(null);
                      }}
                    >
                      Anular
                    </button>
                  )}
                </div>

                {anularTarget === a.id_aportacion && (
                  <div className="mt-2 border-t pt-2 space-y-2">
                    <input
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                      placeholder="Motivo de la anulación"
                      maxLength={500}
                      autoFocus
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs"
                        onClick={() => {
                          setAnularTarget(null);
                          setMotivo("");
                        }}
                        disabled={busy}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold text-xs disabled:opacity-60"
                        onClick={() => confirmarAnular(a.id_aportacion)}
                        disabled={busy}
                      >
                        {busy ? "Anulando…" : "Confirmar anulación"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
