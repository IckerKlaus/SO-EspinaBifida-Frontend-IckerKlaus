import { useEffect, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { Loader2, Minus, Plus } from "lucide-react";
import { listCitas } from "@api/appointments";
import { getDisponibilidad } from "@api/specialists";
import {
  buildAvailableSlots,
  DURACION_CITA_DEFAULT,
  DURACION_CITA_MAX,
  DURACION_CITA_MIN,
  DURACION_CITA_STEP,
  formatFechaLegible,
  type AppointmentSlot,
} from "@lib/appointmentSlots";

function isoDateToday(): string {
  const d = new Date();
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
}

type CitaHorarioPickerProps = {
  idEspecialista: number | "";
  fecha: string;
  onFechaChange: (fecha: string) => void;
  duracion: number;
  onDuracionChange: (duracion: number) => void;
  selectedMinutes: number | null;
  onSelectMinutes: (minutes: number | null) => void;
  excludeCitaId?: number;
};

export function useCitaHorarioDefaults() {
  return {
    fecha: isoDateToday(),
    duracion: DURACION_CITA_DEFAULT,
    selectedMinutes: null as number | null,
  };
}

function DurationStepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  const dec = () => onChange(Math.max(DURACION_CITA_MIN, value - DURACION_CITA_STEP));
  const inc = () => onChange(Math.min(DURACION_CITA_MAX, value + DURACION_CITA_STEP));

  return (
    <div className="flex items-center gap-2 mt-1">
      <button
        type="button"
        className="w-9 h-9 rounded-lg border-2 border-aebnl-border flex items-center justify-center
                   text-aebnl-primary disabled:opacity-40 disabled:cursor-not-allowed"
        onClick={dec}
        disabled={value <= DURACION_CITA_MIN}
        aria-label="Reducir duración"
      >
        <Minus size={16} />
      </button>
      <span className="min-w-[5.5rem] text-center text-[15px] font-bold text-aebnl-primary tabular-nums">
        {value} min
      </span>
      <button
        type="button"
        className="w-9 h-9 rounded-lg border-2 border-aebnl-border flex items-center justify-center
                   text-aebnl-primary disabled:opacity-40 disabled:cursor-not-allowed"
        onClick={inc}
        disabled={value >= DURACION_CITA_MAX}
        aria-label="Aumentar duración"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

export default function CitaHorarioPicker({
  idEspecialista,
  fecha,
  onFechaChange,
  duracion,
  onDuracionChange,
  selectedMinutes,
  onSelectMinutes,
  excludeCitaId,
}: CitaHorarioPickerProps) {
  const [slots, setSlots] = useState<AppointmentSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (idEspecialista === "" || !fecha) {
      setSlots([]);
      onSelectMinutes(null);
      return;
    }

    let cancelled = false;
    void (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const [ventanas, citas] = await Promise.all([
          getDisponibilidad(Number(idEspecialista)),
          listCitas({
            id_especialista: Number(idEspecialista),
            fecha_desde: fecha,
            fecha_hasta: fecha,
          }),
        ]);
        if (cancelled) return;
        const available = buildAvailableSlots(fecha, ventanas, duracion, citas, excludeCitaId);
        setSlots(available);
      } catch (e) {
        if (!cancelled) {
          setSlots([]);
          setLoadError(getUserFriendlyErrorMessage(e, "No se pudieron cargar los horarios disponibles."));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [idEspecialista, fecha, duracion, excludeCitaId]);

  useEffect(() => {
    if (selectedMinutes != null && !slots.some((s) => s.minutes === selectedMinutes)) {
      onSelectMinutes(null);
    }
  }, [slots, selectedMinutes, onSelectMinutes]);

  return (
    <div className="space-y-3">
      <div>
        <label className="text-[11px] font-bold text-aebnl-text-muted uppercase">Fecha</label>
        <input
          type="date"
          className="w-full border-2 border-aebnl-border rounded-xl px-3 py-2 mt-1"
          value={fecha}
          min={isoDateToday()}
          onChange={(e) => onFechaChange(e.target.value)}
          aria-label="Seleccionar fecha"
        />
        {fecha && (
          <p className="text-[13px] text-aebnl-text-muted mt-2 leading-snug">
            <span className="font-semibold text-aebnl-primary">Fecha agendada:</span>{" "}
            {formatFechaLegible(fecha)}
          </p>
        )}
      </div>

      <div>
        <label className="text-[11px] font-bold text-aebnl-text-muted uppercase">Duración</label>
        <DurationStepper
          value={duracion}
          onChange={(next) => {
            onDuracionChange(next);
            onSelectMinutes(null);
          }}
        />
      </div>

      <div>
        <label className="text-[11px] font-bold text-aebnl-text-muted uppercase">Horario disponible</label>
        {idEspecialista === "" ? (
          <p className="text-[13px] text-aebnl-text-muted mt-2">Seleccione un especialista.</p>
        ) : loading ? (
          <div className="flex items-center gap-2 text-sm text-aebnl-text-muted mt-2">
            <Loader2 className="animate-spin" size={16} /> Cargando horarios…
          </div>
        ) : loadError ? (
          <p className="text-[13px] text-aebnl-danger mt-2">{loadError}</p>
        ) : slots.length === 0 ? (
          <p className="text-[13px] text-aebnl-text-muted mt-2 leading-snug">
            No hay cupos para esta fecha con la duración elegida. Pruebe otro día o revise la
            disponibilidad del especialista.
          </p>
        ) : (
          <div
            className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-0.5"
            role="listbox"
            aria-label="Horarios disponibles"
          >
            {slots.map((slot) => {
              const selected = selectedMinutes === slot.minutes;
              return (
                <button
                  key={slot.minutes}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`rounded-xl border-2 px-2 py-2 text-[13px] font-semibold font-mono transition-colors ${
                    selected
                      ? "border-aebnl-primary bg-aebnl-primary text-white"
                      : "border-aebnl-border bg-white text-aebnl-primary hover:border-aebnl-primary/50"
                  }`}
                  onClick={() => onSelectMinutes(slot.minutes)}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
