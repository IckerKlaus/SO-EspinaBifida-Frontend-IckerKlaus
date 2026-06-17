import { isAxiosError } from "axios";
import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type {
  CitaCancelarPayload,
  CitaCreatePayload,
  CitaOut,
  CitaReprogramarPayload,
  ListCitasParams,
} from "@schemas/appointments";
import {
  AppointmentConflictError,
  parseConflictoDetail,
} from "@schemas/appointments";

const BASE = "/citas";

/** Mensaje único mostrado en la UI ante conflicto de horario / cupo ocupado. */
export const CUPO_RESERVADO_MENSAJE =
  "Este horario ya tiene una cita reservada. Elija otro cupo o una de las sugerencias disponibles.";

function httpStatus(e: unknown): number | undefined {
  if (!isAxiosError(e) || !e.response) return undefined;
  const s = e.response.status;
  return typeof s === "number" ? s : Number(s);
}

function isAxiosNoResponse(e: unknown): boolean {
  if (!isAxiosError(e) || e.response) return false;
  const code = e.code;
  const msg = typeof e.message === "string" ? e.message.toLowerCase() : "";
  return code === "ERR_NETWORK" || msg.includes("network");
}

function conflictDetailFromResponse(data: unknown): unknown {
  if (!data || typeof data !== "object") return null;
  const o = data as Record<string, unknown>;
  if ("detail" in o) return o.detail;
  if ("mensaje" in o || "error" in o) return o;
  return null;
}

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, {
    conflicto: CUPO_RESERVADO_MENSAJE,
    fallback: "No se pudo completar la operación con la cita.",
  });
}

function throwIfConflict(e: unknown): void {
  if (!isAxiosError(e) || httpStatus(e) !== 409) return;
  const parsed = parseConflictoDetail(conflictDetailFromResponse(e.response?.data));
  const sugerencias = parsed?.sugerencias ?? [];
  throw new AppointmentConflictError(CUPO_RESERVADO_MENSAJE, sugerencias);
}

function throwAfterConflictHandled(e: unknown): never {
  throwIfConflict(e);
  if (isAxiosNoResponse(e)) {
    throw new Error(errorMessage(e));
  }
  throw new Error(errorMessage(e));
}

export async function listCitas(params?: ListCitasParams): Promise<CitaOut[]> {
  try {
    const { data } = await axios.get<CitaOut[]>(BASE, { params });
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function getCita(id: number): Promise<CitaOut> {
  try {
    const { data } = await axios.get<CitaOut>(`${BASE}/${id}`);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function createCita(payload: CitaCreatePayload): Promise<CitaOut> {
  try {
    const { data } = await axios.post<CitaOut>(BASE, payload);
    return data;
  } catch (e) {
    throwAfterConflictHandled(e);
  }
}

export async function reprogramarCita(
  id: number,
  payload: CitaReprogramarPayload,
): Promise<CitaOut> {
  try {
    const { data } = await axios.patch<CitaOut>(`${BASE}/${id}`, payload);
    return data;
  } catch (e) {
    throwAfterConflictHandled(e);
  }
}

export async function cancelarCita(id: number, payload: CitaCancelarPayload): Promise<CitaOut> {
  try {
    const { data } = await axios.post<CitaOut>(`${BASE}/${id}/cancelar`, payload);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function completarCita(id: number): Promise<CitaOut> {
  try {
    const { data } = await axios.post<CitaOut>(`${BASE}/${id}/completar`);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
