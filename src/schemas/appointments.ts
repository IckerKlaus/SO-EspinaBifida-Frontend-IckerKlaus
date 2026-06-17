/** Respuestas y payloads del API `/citas` y catálogos relacionados. */

export type CitaEstatus = "PROGRAMADA" | "COMPLETADA" | "CANCELADA";

export type CitaOut = {
  id_cita: number;
  folio: number;
  curp?: string | null;
  beneficiario_nombre?: string | null;
  id_especialista: number;
  id_tipo_servicio: number;
  nombre_especialista?: string | null;
  descripcion_tipo_servicio?: string | null;
  fecha_cita: string;
  hora_inicio: string;
  hora_fin?: string | null;
  duracion_minutos?: number | null;
  notas?: string | null;
  estatus: string;
  id_usuario_registro?: number | null;
  fecha_creacion: string;
  fecha_modificacion?: string | null;
};

export type CitaCreatePayload = {
  folio?: number | null;
  curp?: string | null;
  id_especialista: number;
  id_tipo_servicio: number;
  hora_inicio: string;
  duracion_minutos: number;
  notas?: string | null;
};

export type CitaReprogramarPayload = {
  motivo: string;
  hora_inicio: string;
  duracion_minutos?: number | null;
};

export type CitaCancelarPayload = {
  motivo: string;
};

export type ConflictoCitaDetail = {
  error: string;
  mensaje: string;
  sugerencias: { inicio: string; fin: string }[];
};

export function parseConflictoDetail(detail: unknown): ConflictoCitaDetail | null {
  if (detail == null) return null;
  if (typeof detail === "string") {
    const t = detail.trim();
    if (!t) return null;
    try {
      return parseConflictoDetail(JSON.parse(t) as unknown);
    } catch {
      return { error: "conflicto_de_horario", mensaje: t, sugerencias: [] };
    }
  }
  if (typeof detail !== "object") return null;
  const o = detail as Record<string, unknown>;

  const mensaje =
    typeof o.mensaje === "string"
      ? o.mensaje
      : typeof o.message === "string"
        ? o.message
        : null;
  if (!mensaje) return null;

  const errCode = typeof o.error === "string" ? o.error : "conflicto_de_horario";
  const rawList = Array.isArray(o.sugerencias) ? o.sugerencias : [];
  const sugerencias = rawList.filter(
    (x): x is { inicio: string; fin: string } =>
      typeof x === "object" &&
      x !== null &&
      typeof (x as { inicio?: unknown }).inicio === "string" &&
      typeof (x as { fin?: unknown }).fin === "string",
  );

  return { error: errCode, mensaje, sugerencias };
}

export type ListCitasParams = {
  folio?: number;
  curp?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
  id_especialista?: number;
  id_tipo_servicio?: number;
  estatus?: CitaEstatus;
};

export class AppointmentConflictError extends Error {
  readonly sugerencias: { inicio: string; fin: string }[];

  constructor(message: string, sugerencias: { inicio: string; fin: string }[]) {
    super(message);
    this.name = "AppointmentConflictError";
    this.sugerencias = sugerencias;
  }
}
