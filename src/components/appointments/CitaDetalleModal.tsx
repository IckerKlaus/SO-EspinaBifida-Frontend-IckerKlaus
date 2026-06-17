import { Check, Pencil, XCircle } from "lucide-react";
import type { CitaOut } from "@schemas/appointments";
import { colorForTipoServicio } from "@components/appointments/serviceColors";

function fmtFechaHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const fecha = d.toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const hora = d.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
  return `${fecha.charAt(0).toUpperCase() + fecha.slice(1)}, ${hora}`;
}

function labelEstatus(e: string): string {
  if (e === "PROGRAMADA") return "Programada";
  if (e === "COMPLETADA") return "Completada";
  if (e === "CANCELADA") return "Cancelada";
  return e;
}

function estatusBadgeClass(e: string): string {
  if (e === "PROGRAMADA") return "badge-pendiente";
  if (e === "COMPLETADA") return "badge-confirmada";
  if (e === "CANCELADA") return "badge-cancelada";
  return "badge-info";
}

export default function CitaDetalleModal({
  cita,
  onClose,
  onReprogramar,
  onCancelar,
  onCompletar,
}: {
  cita: CitaOut;
  onClose: () => void;
  onReprogramar: (c: CitaOut) => void;
  onCancelar: (c: CitaOut) => void;
  onCompletar: (c: CitaOut) => void;
}) {
  const color = colorForTipoServicio(cita.id_tipo_servicio);
  const editable = cita.estatus === "PROGRAMADA";

  return (
    <div className="modal-overlay p-4 py-8 sm:py-10 overflow-y-auto" onClick={onClose}>
      <div
        className="bg-white rounded-3xl max-w-lg w-full max-h-[min(40rem,calc(100vh-4rem))] flex flex-col overflow-hidden shadow-xl my-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cita-detalle-title"
      >
        <div className="px-6 pt-6 shrink-0 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className={`inline-block w-3 h-3 rounded-full shrink-0 ${color.dot}`} />
              <h2 id="cita-detalle-title" className="text-lg font-extrabold text-aebnl-primary">
                Detalle de cita
              </h2>
            </div>
            <p className="text-[12px] text-aebnl-text-muted mt-1">Folio #{cita.folio}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full p-1 text-aebnl-text-muted hover:text-aebnl-primary hover:bg-aebnl-bg"
            aria-label="Cerrar detalle"
          >
            <XCircle size={26} />
          </button>
        </div>

        <div className="px-6 pt-4 pb-4 flex-1 min-h-0 overflow-y-auto space-y-3 text-[13px]">
          <Field label="Beneficiario" value={cita.beneficiario_nombre ?? cita.curp ?? "—"} />
          {cita.curp && <Field label="CURP" value={cita.curp} mono />}
          <Field label="Especialista" value={cita.nombre_especialista ?? `#${cita.id_especialista}`} />
          <Field
            label="Tipo de servicio"
            value={cita.descripcion_tipo_servicio ?? `#${cita.id_tipo_servicio}`}
          />
          <Field label="Fecha y hora" value={fmtFechaHora(cita.hora_inicio)} />
          {cita.duracion_minutos != null && (
            <Field label="Duración" value={`${cita.duracion_minutos} min`} />
          )}
          <div>
            <div className="text-[11px] font-bold uppercase text-aebnl-text-muted">Estatus</div>
            <div className="mt-1">
              <span className={`badge ${estatusBadgeClass(cita.estatus)}`}>
                {labelEstatus(cita.estatus)}
              </span>
            </div>
          </div>
          {cita.notas && <Field label="Notas" value={cita.notas} />}
        </div>

        {editable && (
          <div className="px-6 py-4 border-t border-aebnl-border shrink-0 flex flex-col gap-2 bg-white">
            <button
              type="button"
              className="btn-primary w-full justify-center"
              onClick={() => onCompletar(cita)}
            >
              <Check size={16} aria-hidden />
              Completar
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-outline flex-1 justify-center"
                onClick={() => onReprogramar(cita)}
              >
                <Pencil size={16} aria-hidden />
                Reprogramar
              </button>
              <button
                type="button"
                className="btn-danger-compact flex-1 justify-center"
                onClick={() => onCancelar(cita)}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-[11px] font-bold uppercase text-aebnl-text-muted">{label}</div>
      <div className={`mt-0.5 font-medium text-aebnl-text ${mono ? "font-mono text-[12px]" : ""}`}>
        {value}
      </div>
    </div>
  );
}
