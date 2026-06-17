import { isAxiosError } from "axios";
import axios from "@api/axios";
import { detailFromResponseData, getUserFriendlyErrorMessage } from "@lib/userFriendlyError";

const COMODATO_ARTICULOS = "/comodato/articulos";
const COMODATO_PREFILL = "/comodato/prefill";
const COMODATO_EMIT = "/comodato/emitir.pdf";

async function comodatoErrorMessage(e: unknown): Promise<string> {
  if (isAxiosError(e) && e.response) {
    const detail = await detailFromResponseData(e.response.data);
    if (detail) return detail;
  }
  return getUserFriendlyErrorMessage(e, "No se pudo completar el comodato.");
}

export type ComodatoArticuloListItem = {
  id_articulo: number;
  clave_articulo: string;
  descripcion: string;
  cuota_recuperacion_a: string;
  cuota_recuperacion_b: string;
};

export type ComodatoPrefillResponse = {
  folio: number;
  id_articulo: number;
  beneficiario: {
    nombres_completos: string;
    curp: string;
    folio: number;
    domicilio: string;
    telefono: string | null;
    correo: string | null;
    tipo_cuota: string;
  };
  equipo: {
    clave_articulo: string;
    descripcion: string;
  };
  cuota_sugerida: string;
  fecha_inicio_sugerida: string;
  fecha_fin_estimada_sugerida: string | null;
  texto_observaciones_servicio: string | null;
};

export type ComodatoEmitPayload = {
  folio: number;
  id_articulo: number;
  id_servicio_existente?: number | null;
  descripcion_equipo_pdf: string;
  cuota_recuperacion: string;
  notas_estado_equipo?: string | null;
  observaciones_contrato?: string | null;
  fecha_inicio: string;
  fecha_fin_estimada?: string | null;
  lugar_y_fecha_emision?: string | null;
};

export async function fetchComodatoArticulos(): Promise<ComodatoArticuloListItem[]> {
  try {
    const { data } = await axios.get<ComodatoArticuloListItem[]>(COMODATO_ARTICULOS);
    return data;
  } catch (e) {
    throw new Error(await comodatoErrorMessage(e));
  }
}

export async function fetchComodatoPrefill(
  folio: number,
  articleId: number,
): Promise<ComodatoPrefillResponse> {
  const q = `?folio=${folio}&article_id=${articleId}`;
  try {
    const { data } = await axios.get<ComodatoPrefillResponse>(`${COMODATO_PREFILL}${q}`);
    return data;
  } catch (e) {
    throw new Error(await comodatoErrorMessage(e));
  }
}

function filenameFromContentDisposition(cd: string | null): string | null {
  if (!cd) return null;
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  return m?.[1]?.trim() || null;
}

export async function postComodatoPdf(payload: ComodatoEmitPayload): Promise<{ blob: Blob; filename: string }> {
  const body = {
    ...payload,
    id_servicio_existente: payload.id_servicio_existente ?? null,
  };
  try {
    const res = await axios.post<Blob>(COMODATO_EMIT, body, {
      responseType: "blob",
      headers: { Accept: "application/pdf" },
    });
    const cd = res.headers["content-disposition"] ?? res.headers["Content-Disposition"];
    const fn =
      filenameFromContentDisposition(typeof cd === "string" ? cd : Array.isArray(cd) ? cd[0] : null) ||
      "comodato_contrato.pdf";
    return { blob: res.data, filename: fn };
  } catch (e) {
    throw new Error(await comodatoErrorMessage(e));
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
