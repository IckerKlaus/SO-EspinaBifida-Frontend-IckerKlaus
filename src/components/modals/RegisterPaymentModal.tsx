import { useEffect, useMemo, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { Link2, Loader2, XCircle } from "lucide-react";
import SearchableSelect from "@components/SearchableSelect";
import { createPayment, listCuotasPendientes, listDonationFunds } from "@api/payments";
import { listBeneficiaries } from "@api/patient";
import { beneficiarioFullName } from "@lib/beneficiaryName";
import type { BeneficiaryListRow } from "@schemas/beneficiaryList";
import {
  METODO_PAGO,
  METODO_PAGO_LABEL,
  TIPO_CONCEPTO_LABEL,
  TIPO_CONCEPTO_PAGO,
  type CreatePaymentPayload,
  type CuotaPendienteAlerta,
  type DonationFund,
  type MetodoPago,
  type PaymentResponse,
  type TipoConceptoPago,
} from "@schemas/payments";

interface Props {
  onClose: () => void;
  onCreated: (p: PaymentResponse) => void;
  /** Folio preseleccionado (p. ej. al saldar desde una alerta). */
  initialFolio?: number | null;
  /** Cuota pendiente a saldar; prellena monto, concepto y vínculo. */
  initialCuota?: CuotaPendienteAlerta | null;
}

/** Vínculo del pago a la cuota que está saldando (servicio o membresía). */
type CuotaLink = {
  id_servicio: number | null;
  id_membresia: number | null;
  descripcion: string;
};

function today(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function fmtMoney(v: string | number): string {
  const n = Number(v ?? 0);
  return `$${(isFinite(n) ? n : 0).toFixed(2)}`;
}

function cuotaToLink(c: CuotaPendienteAlerta): CuotaLink {
  return {
    id_servicio: c.id_servicio,
    id_membresia: c.id_membresia,
    descripcion: c.tipo_origen === "MEMBRESIA" ? "Membresía anual" : c.tipo_servicio,
  };
}

export default function RegisterPaymentModal({
  onClose,
  onCreated,
  initialFolio = null,
  initialCuota = null,
}: Props) {
  const [fecha, setFecha] = useState<string>(today);
  const [metodo, setMetodo] = useState<MetodoPago>("EFECTIVO");
  const [tipo, setTipo] = useState<TipoConceptoPago>(initialCuota?.tipo_concepto ?? "CONSULTA");
  const [concepto, setConcepto] = useState<string>(
    initialCuota
      ? (initialCuota.tipo_origen === "MEMBRESIA"
          ? "Cuota de membresía anual"
          : `Cuota de recuperación — ${initialCuota.tipo_servicio}`)
      : "",
  );
  const [monto, setMonto] = useState<string>(
    initialCuota ? Number(initialCuota.saldo_pendiente).toFixed(2) : "0.00",
  );
  const [selectedFolio, setSelectedFolio] = useState<number | null>(
    initialCuota?.folio ?? initialFolio,
  );
  const [link, setLink] = useState<CuotaLink | null>(
    initialCuota ? cuotaToLink(initialCuota) : null,
  );
  const [idFondo, setIdFondo] = useState<string>("");
  const [montoDonativo, setMontoDonativo] = useState<string>("0.00");
  const [observaciones, setObservaciones] = useState<string>("");

  const [beneficiarios, setBeneficiarios] = useState<BeneficiaryListRow[]>([]);
  const [benefLoading, setBenefLoading] = useState(true);
  const [fondos, setFondos] = useState<DonationFund[]>([]);
  const [cuotas, setCuotas] = useState<CuotaPendienteAlerta[]>([]);
  const [cuotasLoading, setCuotasLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setBenefLoading(true);
    Promise.all([listBeneficiaries(), listDonationFunds(true)])
      .then(([benef, fondosList]) => {
        if (!alive) return;
        setBeneficiarios(benef);
        setFondos(fondosList);
      })
      .catch(() => {
        if (!alive) return;
        setBeneficiarios([]);
        setFondos([]);
      })
      .finally(() => {
        if (alive) setBenefLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Carga las cuotas pendientes del beneficiario seleccionado.
  useEffect(() => {
    if (selectedFolio == null) {
      setCuotas([]);
      return;
    }
    let alive = true;
    setCuotasLoading(true);
    listCuotasPendientes(selectedFolio)
      .then((res) => {
        if (alive) setCuotas(res.items);
      })
      .catch(() => {
        if (alive) setCuotas([]);
      })
      .finally(() => {
        if (alive) setCuotasLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [selectedFolio]);

  const montoNum = useMemo(() => Number(monto || "0"), [monto]);
  const donativoNum = useMemo(() => Number(montoDonativo || "0"), [montoDonativo]);
  const montoBenef = useMemo(
    () => Math.max(0, +(montoNum - donativoNum).toFixed(2)),
    [montoNum, donativoNum],
  );
  const fondoSeleccionado = useMemo(
    () => fondos.find((f) => String(f.id_fondo) === idFondo) ?? null,
    [fondos, idFondo],
  );
  const saldoFondoActual = fondoSeleccionado ? Number(fondoSeleccionado.saldo_actual) : null;
  const saldoInsuficiente =
    saldoFondoActual !== null && donativoNum > saldoFondoActual && donativoNum > 0;

  function tomarCuota(c: CuotaPendienteAlerta) {
    setLink(cuotaToLink(c));
    setTipo(c.tipo_concepto);
    setMonto(Number(c.saldo_pendiente).toFixed(2));
    setConcepto(
      c.tipo_origen === "MEMBRESIA"
        ? "Cuota de membresía anual"
        : `Cuota de recuperación — ${c.tipo_servicio}`,
    );
  }

  function selectBeneficiario(folio: number | null) {
    // Al cambiar de beneficiario el vínculo a una cuota deja de ser válido;
    // si se reconfirma el mismo, se conserva la cuota tomada.
    if (folio !== selectedFolio) setLink(null);
    setSelectedFolio(folio);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    if (selectedFolio == null) {
      setErr("Selecciona al beneficiario.");
      return;
    }
    if (!concepto.trim()) {
      setErr("El concepto es obligatorio.");
      return;
    }
    if (!(montoNum > 0)) {
      setErr("El monto debe ser mayor a 0.");
      return;
    }
    if (donativoNum > montoNum) {
      setErr("El monto de donativo no puede exceder el monto total.");
      return;
    }
    if (donativoNum > 0 && !idFondo) {
      setErr("Selecciona un fondo para aplicar donativo.");
      return;
    }
    if (saldoInsuficiente) {
      setErr(`Saldo insuficiente en el fondo seleccionado.`);
      return;
    }

    const payload: CreatePaymentPayload = {
      fecha_pago: fecha,
      metodo_pago: metodo,
      tipo_concepto: tipo,
      concepto: concepto.trim(),
      monto: monto,
      folio: selectedFolio,
      observaciones: observaciones.trim() || null,
      ...(link?.id_servicio ? { id_servicio: link.id_servicio } : {}),
      ...(link?.id_membresia ? { id_membresia: link.id_membresia } : {}),
      ...(donativoNum > 0 && idFondo
        ? { id_fondo_donativo: Number(idFondo), monto_donativo: montoDonativo }
        : {}),
    };

    setBusy(true);
    try {
      const p = await createPayment(payload);
      onCreated(p);
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudo registrar el pago."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-xl max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-semibold">Registrar pago</h3>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700"
            aria-label="Cerrar"
          >
            <XCircle size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="text-xs font-medium text-slate-600">Beneficiario</label>
            <SearchableSelect<BeneficiaryListRow>
              className="mt-1"
              items={beneficiarios}
              loading={benefLoading}
              value={selectedFolio}
              onChange={(v) => selectBeneficiario(v == null ? null : Number(v))}
              getKey={(b) => b.folio}
              getLabel={(b) => `${beneficiarioFullName(b)} — Folio ${b.folio}`}
              getSublabel={(b) => `CURP ${b.curp} · Cuota ${b.tipo_cuota}`}
              getSearchText={(b) => `${beneficiarioFullName(b)} ${b.curp} ${b.folio}`}
              placeholder="Busca por nombre, CURP o folio…"
              emptyText="Sin beneficiarios que coincidan."
            />
          </div>

          {selectedFolio != null && (
            <div className="col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">
                  Cuotas pendientes del beneficiario
                </span>
                {cuotasLoading && <Loader2 className="animate-spin text-slate-400" size={16} />}
              </div>
              {!cuotasLoading && cuotas.length === 0 ? (
                <div className="text-xs text-slate-500 italic">
                  Este beneficiario no tiene cuotas pendientes.
                </div>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {cuotas.map((c) => {
                    const isTaken =
                      (c.id_servicio != null && link?.id_servicio === c.id_servicio) ||
                      (c.id_membresia != null && link?.id_membresia === c.id_membresia);
                    return (
                      <div
                        key={`${c.tipo_origen}-${c.folio}-${c.id_servicio ?? "s"}-${c.id_membresia ?? "m"}`}
                        className={
                          "flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs " +
                          (isTaken
                            ? "border-aebnl-primary bg-aebnl-accent-soft"
                            : "border-rose-200 bg-white")
                        }
                      >
                        <div>
                          <div className="font-medium text-slate-700">
                            {c.tipo_origen === "MEMBRESIA" ? "Membresía anual" : c.tipo_servicio}
                          </div>
                          <div className="text-slate-500">
                            Saldo {fmtMoney(c.saldo_pendiente)} · {c.dias_pendiente} días
                          </div>
                        </div>
                        <button
                          type="button"
                          className={
                            "shrink-0 rounded-lg px-3 py-1 font-semibold " +
                            (isTaken
                              ? "bg-aebnl-primary text-white"
                              : "border border-aebnl-primary text-aebnl-primary")
                          }
                          onClick={() => tomarCuota(c)}
                        >
                          {isTaken ? "Tomada" : "Tomar"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-slate-600">Fecha del pago</label>
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              required
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Método de pago</label>
            <select
              value={metodo}
              onChange={(e) => setMetodo(e.target.value as MetodoPago)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
            >
              {METODO_PAGO.map((m) => (
                <option key={m} value={m}>
                  {METODO_PAGO_LABEL[m]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">Tipo de concepto</label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoConceptoPago)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
            >
              {TIPO_CONCEPTO_PAGO.map((t) => (
                <option key={t} value={t}>
                  {TIPO_CONCEPTO_LABEL[t]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Monto total (MXN)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              required
            />
          </div>

          <div className="col-span-2">
            <label className="text-xs font-medium text-slate-600">Concepto</label>
            <input
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              placeholder="Descripción del pago"
              required
            />
          </div>

          {link && (
            <div className="col-span-2 flex items-center justify-between gap-2 rounded-lg bg-aebnl-accent-soft px-3 py-2 text-xs text-aebnl-primary">
              <span className="flex items-center gap-1">
                <Link2 size={14} /> Saldando cuota: <strong>{link.descripcion}</strong>
              </span>
              <button
                type="button"
                className="underline"
                onClick={() => setLink(null)}
              >
                Quitar vínculo
              </button>
            </div>
          )}

          <div className="col-span-2 border-t pt-3">
            <h4 className="text-sm font-semibold text-slate-700">Donativo (opcional)</h4>
            <p className="text-xs text-slate-500">
              Si parte o todo el pago se cubre con un fondo de donativos, selecciónalo y registra el
              monto. Se descontará del saldo disponible.
            </p>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <div>
                <label className="text-xs font-medium text-slate-600">Fondo de donativo</label>
                <select
                  value={idFondo}
                  onChange={(e) => setIdFondo(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                >
                  <option value="">— Sin donativo —</option>
                  {fondos.map((f) => (
                    <option key={f.id_fondo} value={f.id_fondo}>
                      {f.nombre} (saldo: ${Number(f.saldo_actual).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Monto del donativo</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={montoDonativo}
                  onChange={(e) => setMontoDonativo(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                  disabled={!idFondo}
                />
              </div>
            </div>
            {idFondo && (
              <div className="mt-2 text-xs text-slate-600">
                <div>
                  Saldo disponible del fondo:{" "}
                  <span className="font-semibold">
                    ${saldoFondoActual?.toFixed(2) ?? "—"}
                  </span>
                </div>
                {saldoInsuficiente && (
                  <div className="text-rose-600 font-semibold">
                    El monto excede el saldo disponible.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="col-span-2 bg-slate-50 rounded-lg px-4 py-3 text-sm">
            <div className="flex justify-between">
              <span>Monto total:</span>
              <span>${isFinite(montoNum) ? montoNum.toFixed(2) : "0.00"}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Cubierto por donativo:</span>
              <span>${isFinite(donativoNum) ? donativoNum.toFixed(2) : "0.00"}</span>
            </div>
            <div className="flex justify-between font-semibold mt-1">
              <span>A cubrir por beneficiario:</span>
              <span>${montoBenef.toFixed(2)}</span>
            </div>
          </div>

          <div className="col-span-2">
            <label className="text-xs font-medium text-slate-600">Observaciones</label>
            <textarea
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              rows={2}
            />
          </div>

          {err && (
            <div className="col-span-2 text-rose-600 bg-rose-50 rounded-lg px-3 py-2 text-sm">
              {err}
            </div>
          )}

          <div className="col-span-2 flex gap-3 justify-end pt-2">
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
              disabled={busy || saldoInsuficiente}
            >
              {busy ? "Registrando…" : "Registrar pago"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
