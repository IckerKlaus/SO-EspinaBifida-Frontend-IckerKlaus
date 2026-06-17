import type { CitaOut } from "@schemas/appointments";
import type { DisponibilidadVentana } from "@schemas/specialists";

export const DURACION_CITA_DEFAULT = 40;
export const DURACION_CITA_STEP = 20;
export const DURACION_CITA_MIN = 20;
export const DURACION_CITA_MAX = 480;
export const SLOT_GRID_MINUTES = 20;

export type AppointmentSlot = {
  minutes: number;
  label: string;
};

/** Lunes = 0 … Domingo = 6 (mismo criterio que disponibilidad recurrente). */
export function jsDayToDiaSemana(jsDay: number): number {
  return (jsDay + 6) % 7;
}

export function parseTimeToMinutes(value: string): number | null {
  const m = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function formatMinutesAsTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const d = new Date(2000, 0, 1, h, m);
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function localDateFromYmd(dateStr: string): Date {
  const [y, mo, d] = dateStr.split("-").map(Number);
  return new Date(y, mo - 1, d, 12, 0, 0, 0);
}

/** Ej.: "martes, 26 de mayo de 2026" */
export function formatFechaLegible(dateStr: string): string {
  const d = localDateFromYmd(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const raw = d.toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function isoDateLocal(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
}

export function slotStartToIso(dateStr: string, startMinutes: number): string {
  const [y, mo, d] = dateStr.split("-").map(Number);
  return new Date(y, mo - 1, d, Math.floor(startMinutes / 60), startMinutes % 60, 0, 0).toISOString();
}

function ventanaActiva(v: DisponibilidadVentana): boolean {
  const a = (v.activo ?? "SI").trim().toUpperCase();
  return a !== "NO" && a !== "N" && a !== "0" && a !== "FALSE";
}

function citaOcupadaEnFecha(c: CitaOut, dateStr: string, excludeCitaId?: number): { start: number; end: number } | null {
  if (excludeCitaId != null && c.id_cita === excludeCitaId) return null;
  if (c.estatus === "CANCELADA") return null;

  const startDt = new Date(c.hora_inicio);
  if (Number.isNaN(startDt.getTime())) return null;
  if (isoDateLocal(startDt) !== dateStr) return null;

  const start = startDt.getHours() * 60 + startDt.getMinutes();
  let end: number;
  if (c.hora_fin) {
    const endDt = new Date(c.hora_fin);
    if (Number.isNaN(endDt.getTime())) {
      end = start + (c.duracion_minutos ?? DURACION_CITA_DEFAULT);
    } else {
      end = endDt.getHours() * 60 + endDt.getMinutes();
    }
  } else {
    end = start + (c.duracion_minutos ?? DURACION_CITA_DEFAULT);
  }
  if (end <= start) end = start + DURACION_CITA_STEP;
  return { start, end };
}

function overlaps(start: number, end: number, busy: { start: number; end: number }): boolean {
  return start < busy.end && busy.start < end;
}

export function buildAvailableSlots(
  dateStr: string,
  ventanas: DisponibilidadVentana[],
  duracionMinutos: number,
  citas: CitaOut[],
  excludeCitaId?: number,
): AppointmentSlot[] {
  const ref = localDateFromYmd(dateStr);
  const dia = jsDayToDiaSemana(ref.getDay());
  const ventanasDia = ventanas.filter((v) => ventanaActiva(v) && v.dia_semana === dia);

  const busy = citas
    .map((c) => citaOcupadaEnFecha(c, dateStr, excludeCitaId))
    .filter((x): x is { start: number; end: number } => x != null);

  const todayStr = isoDateLocal(new Date());
  const nowMinutes =
    dateStr === todayStr ? new Date().getHours() * 60 + new Date().getMinutes() : null;

  const seen = new Set<number>();
  const slots: AppointmentSlot[] = [];

  for (const v of ventanasDia) {
    const winStart = parseTimeToMinutes(v.hora_inicio);
    const winEnd = parseTimeToMinutes(v.hora_fin);
    if (winStart == null || winEnd == null || winStart >= winEnd) continue;

    for (let start = winStart; start + duracionMinutos <= winEnd; start += SLOT_GRID_MINUTES) {
      if (nowMinutes != null && start < nowMinutes) continue;
      const end = start + duracionMinutos;
      if (busy.some((b) => overlaps(start, end, b))) continue;
      if (seen.has(start)) continue;
      seen.add(start);
      slots.push({ minutes: start, label: formatMinutesAsTime(start) });
    }
  }

  slots.sort((a, b) => a.minutes - b.minutes);
  return slots;
}
