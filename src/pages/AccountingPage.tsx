import { useCallback, useEffect, useMemo, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { AlertTriangle, CircleDollarSign, Plus, RefreshCcw, Wallet } from "lucide-react";
import StatsCard from "@components/StatsCard";
import RegisterPaymentModal from "@components/modals/RegisterPaymentModal";
import AdjustmentModal from "@components/modals/AdjustmentModal";
import AddDonationModal from "@components/modals/AddDonationModal";
import DonationHistoryModal from "@components/modals/DonationHistoryModal";
import {
  listCuotasPendientes,
  listDonationFunds,
  listPayments,
} from "@api/payments";
import {
  METODO_PAGO_LABEL,
  TIPO_CONCEPTO_LABEL,
  TIPO_CONCEPTO_PAGO,
  type CuotaPendienteAlerta,
  type DonationFund,
  type PaymentListRow,
  type TipoConceptoPago,
} from "@schemas/payments";

function fmtMoney(v: string | number | null | undefined): string {
  const n = Number(v ?? 0);
  if (!isFinite(n)) return "$0.00";
  return `$${n.toFixed(2)}`;
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    const d = new Date(`${iso}T12:00:00`);
    return d.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return iso;
  }
}

export default function AccountingPage() {
  const [pagos, setPagos] = useState<PaymentListRow[]>([]);
  const [totalMonto, setTotalMonto] = useState<string>("0");
  const [totalDonativo, setTotalDonativo] = useState<string>("0");
  const [fondos, setFondos] = useState<DonationFund[]>([]);
  const [alertas, setAlertas] = useState<CuotaPendienteAlerta[]>([]);
  const [totalSaldoPendiente, setTotalSaldoPendiente] = useState<string>("0");
  const [filtroTipo, setFiltroTipo] = useState<TipoConceptoPago | "">("");
  const [filtroDesde, setFiltroDesde] = useState<string>("");
  const [filtroHasta, setFiltroHasta] = useState<string>("");
  const [openRegister, setOpenRegister] = useState(false);
  const [cuotaTarget, setCuotaTarget] = useState<CuotaPendienteAlerta | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<PaymentListRow | null>(null);
  const [openAddDonation, setOpenAddDonation] = useState(false);
  const [addDonationFondoId, setAddDonationFondoId] = useState<number | null>(null);
  const [historyFund, setHistoryFund] = useState<DonationFund | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const [pagosRes, fondosRes, alertasRes] = await Promise.all([
        listPayments({
          tipo_concepto: filtroTipo || undefined,
          fecha_desde: filtroDesde || undefined,
          fecha_hasta: filtroHasta || undefined,
        }),
        listDonationFunds(false),
        listCuotasPendientes(),
      ]);
      setPagos(pagosRes.items);
      setTotalMonto(pagosRes.total_monto);
      setTotalDonativo(pagosRes.total_donativo);
      setFondos(fondosRes);
      setAlertas(alertasRes.items);
      setTotalSaldoPendiente(alertasRes.total_saldo_pendiente);
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudieron cargar los datos de contabilidad."));
    } finally {
      setLoading(false);
    }
  }, [filtroTipo, filtroDesde, filtroHasta]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const fondoDisponibleTotal = useMemo(
    () =>
      fondos
        .filter((f) => f.activo === "S")
        .reduce((acc, f) => acc + Number(f.saldo_actual || 0), 0),
    [fondos],
  );

  return (
    <div className="w-full">
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatsCard
          label="Fondos disponibles"
          value={fmtMoney(fondoDisponibleTotal)}
          accentColor="border-l-aebnl-primary"
        />
        <StatsCard
          label="Ingresos registrados"
          value={fmtMoney(totalMonto)}
          accentColor="border-l-aebnl-success"
        />
        <StatsCard
          label="Donativos aplicados"
          value={fmtMoney(totalDonativo)}
          accentColor="border-l-aebnl-gold"
        />
        <StatsCard
          label="Saldo pendiente (alertas)"
          value={fmtMoney(totalSaldoPendiente)}
          accentColor="border-l-aebnl-danger"
        />
      </div>

      {err && (
        <div className="mb-4 bg-rose-50 text-rose-700 rounded-lg px-4 py-2 text-sm">
          {err}
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <div className="card">
            <div className="card-header">
              <span className="card-title flex items-center gap-2">
                <CircleDollarSign size={18} /> Pagos registrados
              </span>
              <div className="flex items-center gap-2">
                <button
                  className="btn-outline flex items-center gap-1"
                  onClick={refresh}
                  disabled={loading}
                  title="Actualizar"
                >
                  <RefreshCcw size={14} /> {loading ? "Actualizando…" : "Actualizar"}
                </button>
                <button
                  className="btn-primary flex items-center gap-1"
                  onClick={() => setOpenRegister(true)}
                >
                  <Plus size={14} /> Registrar pago
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 px-4 py-2 border-b bg-slate-50 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Tipo de concepto</label>
                <select
                  value={filtroTipo}
                  onChange={(e) => setFiltroTipo(e.target.value as TipoConceptoPago | "")}
                  className="w-full border rounded px-2 py-1 bg-white"
                >
                  <option value="">Todos</option>
                  {TIPO_CONCEPTO_PAGO.map((t) => (
                    <option key={t} value={t}>
                      {TIPO_CONCEPTO_LABEL[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Desde</label>
                <input
                  type="date"
                  value={filtroDesde}
                  onChange={(e) => setFiltroDesde(e.target.value)}
                  className="w-full border rounded px-2 py-1 bg-white"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Hasta</label>
                <input
                  type="date"
                  value={filtroHasta}
                  onChange={(e) => setFiltroHasta(e.target.value)}
                  className="w-full border rounded px-2 py-1 bg-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr>
                  <th className="table-header">#</th>
                  <th className="table-header">Fecha</th>
                  <th className="table-header">Beneficiario</th>
                  <th className="table-header">Concepto</th>
                  <th className="table-header">Tipo</th>
                  <th className="table-header">Método</th>
                  <th className="table-header">Monto</th>
                  <th className="table-header">Donativo</th>
                  <th className="table-header">Efectivo final</th>
                  <th className="table-header">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pagos.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="table-cell text-center text-aebnl-text-muted">
                      Sin pagos registrados.
                    </td>
                  </tr>
                ) : (
                  pagos.map((p) => (
                    <tr key={p.id_pago} className="hover:bg-slate-50">
                      <td className="table-cell">{p.id_pago}</td>
                      <td className="table-cell">{fmtDate(p.fecha_pago)}</td>
                      <td className="table-cell">
                        <div className="font-medium">{p.nombres_completos}</div>
                        <div className="text-xs text-slate-500">folio {p.folio}</div>
                      </td>
                      <td className="table-cell">{p.concepto}</td>
                      <td className="table-cell">
                        <span className="text-xs bg-slate-100 rounded px-2 py-0.5">
                          {TIPO_CONCEPTO_LABEL[p.tipo_concepto]}
                        </span>
                      </td>
                      <td className="table-cell">{METODO_PAGO_LABEL[p.metodo_pago]}</td>
                      <td className="table-cell font-medium">{fmtMoney(p.monto)}</td>
                      <td className="table-cell">
                        {Number(p.monto_donativo) > 0 ? (
                          <div>
                            <div className="text-emerald-700 font-medium">
                              {fmtMoney(p.monto_donativo)}
                            </div>
                            <div className="text-xs text-slate-500">
                              {p.fondo_donativo_nombre ?? "—"}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div>{fmtMoney(p.monto_efectivo_final)}</div>
                        {Number(p.ajuste_total) !== 0 && (
                          <div
                            className={
                              Number(p.ajuste_total) < 0
                                ? "text-xs text-rose-600"
                                : "text-xs text-emerald-700"
                            }
                          >
                            ajuste {Number(p.ajuste_total) > 0 ? "+" : ""}
                            {Number(p.ajuste_total).toFixed(2)}
                          </div>
                        )}
                      </td>
                      <td className="table-cell">
                        <button
                          className="text-xs underline text-aebnl-primary"
                          onClick={() => setAdjustTarget(p)}
                        >
                          Ajustar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card">
            <div className="card-header">
              <span className="card-title flex items-center gap-2">
                <Wallet size={18} /> Fondos de donativo
              </span>
              <button
                className="btn-primary flex items-center gap-1 !py-1.5 !text-xs"
                onClick={() => {
                  setAddDonationFondoId(null);
                  setOpenAddDonation(true);
                }}
              >
                <Plus size={13} /> Agregar donación
              </button>
            </div>
            <div className="p-3 space-y-2">
              {fondos.length === 0 ? (
                <div className="text-sm text-slate-500 italic">Sin fondos.</div>
              ) : (
                fondos.map((f) => (
                  <div
                    key={f.id_fondo}
                    className={
                      "border rounded-lg p-3 " +
                      (f.activo === "S" ? "border-slate-200" : "border-slate-100 opacity-60")
                    }
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium text-sm">{f.nombre}</div>
                        {f.observaciones && (
                          <div className="text-xs text-slate-500">{f.observaciones}</div>
                        )}
                      </div>
                      <span
                        className={
                          "text-xs px-2 py-0.5 rounded " +
                          (f.activo === "S"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-600")
                        }
                      >
                        {f.activo === "S" ? "Activo" : "Inactivo"}
                      </span>
                    </div>
                    <div className="mt-2 text-lg font-semibold">{fmtMoney(f.saldo_actual)}</div>
                    <button
                      className="mt-1 text-xs underline text-aebnl-primary"
                      onClick={() => setHistoryFund(f)}
                    >
                      Ver donaciones
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title flex items-center gap-2 text-rose-600">
                <AlertTriangle size={18} /> Cuotas pendientes
              </span>
            </div>
            <div className="p-3 space-y-2">
              {alertas.length === 0 ? (
                <div className="text-sm text-slate-500 italic">
                  Sin alertas. Todos los servicios han sido cubiertos.
                </div>
              ) : (
                alertas.map((a) => (
                  <div
                    key={`${a.tipo_origen}-${a.folio}-${a.id_servicio ?? "s"}-${a.id_membresia ?? "m"}`}
                    className="border border-rose-200 bg-rose-50 rounded-lg p-3"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium text-sm">{a.nombres_completos}</div>
                        <div className="text-xs text-slate-600">
                          folio {a.folio} · {a.tipo_servicio}
                        </div>
                      </div>
                      <span className="text-xs bg-rose-200 text-rose-800 rounded px-2 py-0.5">
                        cuota {a.tipo_cuota}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 text-xs">
                      <div>
                        <div className="text-slate-500">Servicio</div>
                        <div>{fmtMoney(a.importe_servicio)}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">Pagado</div>
                        <div>{fmtMoney(a.monto_pagado)}</div>
                      </div>
                      <div className="col-span-2 mt-1">
                        <div className="text-slate-500">Saldo pendiente</div>
                        <div className="font-semibold text-rose-700">
                          {fmtMoney(a.saldo_pendiente)}
                        </div>
                      </div>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {fmtDate(a.fecha_servicio)} · {a.dias_pendiente} días pendiente
                    </div>
                    <button
                      className="btn-primary w-full justify-center mt-2 !py-2 !text-[13px]"
                      onClick={() => {
                        setCuotaTarget(a);
                        setOpenRegister(true);
                      }}
                    >
                      Saldar cuota
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      {openRegister && (
        <RegisterPaymentModal
          initialCuota={cuotaTarget}
          onClose={() => {
            setOpenRegister(false);
            setCuotaTarget(null);
          }}
          onCreated={() => {
            setOpenRegister(false);
            setCuotaTarget(null);
            refresh();
          }}
        />
      )}
      {adjustTarget && (
        <AdjustmentModal
          payment={adjustTarget}
          onClose={() => setAdjustTarget(null)}
          onAdjusted={() => {
            refresh();
          }}
        />
      )}
      {openAddDonation && (
        <AddDonationModal
          initialFondoId={addDonationFondoId}
          onClose={() => {
            setOpenAddDonation(false);
            setAddDonationFondoId(null);
          }}
          onCreated={() => {
            setOpenAddDonation(false);
            refresh();
          }}
        />
      )}
      {historyFund && (
        <DonationHistoryModal
          fund={historyFund}
          onClose={() => setHistoryFund(null)}
          onChanged={refresh}
          onAddDonation={() => {
            setAddDonationFondoId(historyFund.id_fondo);
            setHistoryFund(null);
            setOpenAddDonation(true);
          }}
        />
      )}
    </div>
  );
}
