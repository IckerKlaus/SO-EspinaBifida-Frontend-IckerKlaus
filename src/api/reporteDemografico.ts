import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { fetchMunicipiosCiudad } from "@api/statistics";
import type {
  EntidadFederativaItem,
  ReporteDemograficoResponse,
} from "@schemas/reporteDemografico";

const BASE = "/reportes-demograficos";
function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo generar el reporte demográfico.");
}

export type ReporteDemograficoQuery = {
  anio?: number;
  id_estado_residencia?: number;
  municipio?: string;
};

function buildParams(q: ReporteDemograficoQuery | undefined): Record<string, string | number> {
  const p: Record<string, string | number> = {};
  if (q?.anio != null) p.anio = q.anio;
  if (q?.id_estado_residencia != null) p.id_estado_residencia = q.id_estado_residencia;
  if (q?.municipio && q.municipio.trim()) p.municipio = q.municipio.trim();
  return p;
}

export async function getReporteDemografico(
  q?: ReporteDemograficoQuery,
  signal?: AbortSignal,
): Promise<ReporteDemograficoResponse> {
  try {
    const { data } = await axios.get<ReporteDemograficoResponse>(BASE, {
      params: buildParams(q),
      signal,
    });
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function downloadReporteDemografico(
  format: "pdf" | "excel",
  q?: ReporteDemograficoQuery,
): Promise<{ blob: Blob; filename: string }> {
  const endpoint = format === "pdf" ? `${BASE}/export/pdf` : `${BASE}/export/excel`;
  try {
    const res = await axios.get(endpoint, {
      params: buildParams(q),
      responseType: "blob",
    });
    const cd = res.headers["content-disposition"] as string | undefined;
    const fechaHoy = new Date().toISOString().slice(0, 10);
    let filename = `Reporte_demograficos_${fechaHoy}.${format === "pdf" ? "pdf" : "xlsx"}`;
    if (cd) {
      const m = /filename="?([^";]+)"?/i.exec(cd);
      if (m?.[1]) filename = m[1].trim();
    }
    return { blob: res.data as Blob, filename };
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function fetchEntidadesFederativas(): Promise<EntidadFederativaItem[]> {
  try {
    const { data } = await axios.get<EntidadFederativaItem[]>(`${BASE}/entidades-federativas`);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export { fetchMunicipiosCiudad };
