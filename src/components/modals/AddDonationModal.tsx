import { useEffect, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { XCircle } from "lucide-react";
import SearchableSelect from "@components/SearchableSelect";
import { createDonation } from "@api/donations";
import { listDonationFunds } from "@api/payments";
import type { CreateDonationPayload } from "@schemas/donations";
import type { DonationFund } from "@schemas/payments";

interface Props {
  onClose: () => void;
  onCreated: () => void;
  /** Si se abre desde un fondo concreto, queda preseleccionado. */
  initialFondoId?: number | null;
}

type Modo = "existente" | "nuevo";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function AddDonationModal({ onClose, onCreated, initialFondoId = null }: Props) {
  const [modo, setModo] = useState<Modo>("existente");
  const [idFondo, setIdFondo] = useState<number | null>(initialFondoId);
  const [nombreFondoNuevo, setNombreFondoNuevo] = useState("");
  const [obsFondoNuevo, setObsFondoNuevo] = useState("");
  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState(today);
  const [donante, setDonante] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [fondos, setFondos] = useState<DonationFund[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    listDonationFunds(true)
      .then((list) => alive && setFondos(list))
      .catch(() => {
        if (!alive) return;
        setFondos([]);
        setErr("No se pudieron cargar los fondos. Inténtalo de nuevo.");
      });
    return () => {
      alive = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    const montoNum = Number(monto || "0");
    if (!(montoNum > 0)) {
      setErr("El monto debe ser mayor a 0.");
      return;
    }
    if (fecha > today()) {
      setErr("La fecha de la donación no puede ser futura.");
      return;
    }
    if (modo === "existente" && idFondo == null) {
      setErr("Selecciona el fondo al que se aplica la donación.");
      return;
    }
    if (modo === "nuevo" && nombreFondoNuevo.trim().length < 2) {
      setErr("Indica el nombre del fondo u organización.");
      return;
    }

    const payload: CreateDonationPayload = {
      monto: montoNum.toFixed(2),
      fecha_aportacion: fecha,
      donante: donante.trim() || null,
      observaciones: observaciones.trim() || null,
      ...(modo === "existente"
        ? { id_fondo: idFondo as number }
        : {
            nombre_fondo_nuevo: nombreFondoNuevo.trim(),
            observaciones_fondo_nuevo: obsFondoNuevo.trim() || null,
          }),
    };

    setBusy(true);
    try {
      await createDonation(payload);
      onCreated();
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudo registrar la donación."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-semibold">Agregar donación</h3>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700"
            aria-label="Cerrar"
          >
            <XCircle size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-600">Destino de la donación</label>
            <div className="mt-1 flex rounded-xl border-2 border-aebnl-border p-1 gap-1 bg-[rgba(0,60,100,0.05)]">
              <button
                type="button"
                className={`flex-1 rounded-lg py-2 text-[13px] font-semibold transition-colors ${
                  modo === "existente"
                    ? "bg-white text-aebnl-primary shadow-sm"
                    : "text-aebnl-text-muted hover:text-aebnl-primary"
                }`}
                onClick={() => setModo("existente")}
              >
                Fondo existente
              </button>
              <button
                type="button"
                className={`flex-1 rounded-lg py-2 text-[13px] font-semibold transition-colors ${
                  modo === "nuevo"
                    ? "bg-white text-aebnl-primary shadow-sm"
                    : "text-aebnl-text-muted hover:text-aebnl-primary"
                }`}
                onClick={() => setModo("nuevo")}
              >
                Nuevo fondo u organización
              </button>
            </div>
          </div>

          {modo === "existente" ? (
            <div>
              <label htmlFor="add-donation-fondo" className="text-xs font-medium text-slate-600">
                Fondo
              </label>
              <SearchableSelect<DonationFund>
                id="add-donation-fondo"
                className="mt-1"
                items={fondos}
                value={idFondo}
                onChange={(v) => setIdFondo(v == null ? null : Number(v))}
                getKey={(f) => f.id_fondo}
                getLabel={(f) => f.nombre}
                getSublabel={(f) => `Saldo actual $${Number(f.saldo_actual).toFixed(2)}`}
                getSearchText={(f) => f.nombre}
                placeholder="Busca un fondo…"
                emptyText="Sin fondos activos."
              />
            </div>
          ) : (
            <>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Nombre del fondo u organización
                </label>
                <input
                  value={nombreFondoNuevo}
                  onChange={(e) => setNombreFondoNuevo(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                  placeholder="Ej. Fondo Empresa XYZ"
                  maxLength={150}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Descripción del fondo (opcional)
                </label>
                <input
                  value={obsFondoNuevo}
                  onChange={(e) => setObsFondoNuevo(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                  placeholder="Para qué se usará este fondo"
                  maxLength={500}
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Monto (MXN)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 mt-1"
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Fecha</label>
              <input
                type="date"
                value={fecha}
                max={today()}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 mt-1"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">Quién donó (opcional)</label>
            <input
              value={donante}
              onChange={(e) => setDonante(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              placeholder="Nombre de la persona u organización donante"
              maxLength={200}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">Observaciones (opcional)</label>
            <textarea
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mt-1"
              rows={2}
              maxLength={500}
            />
          </div>

          {err && (
            <div className="text-rose-600 bg-rose-50 rounded-lg px-3 py-2 text-sm">{err}</div>
          )}

          <div className="flex gap-3 justify-end pt-1">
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
              disabled={busy}
            >
              {busy ? "Guardando…" : "Registrar donación"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
