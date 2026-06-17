import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type { PeriodServiceReportResponse } from "@schemas/periodServiceReport";

const BASE = "/servicios-otorgados/reporte-periodo";
function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo generar el reporte por periodo.");
}

export async function getPeriodServicesReport(
  fechaDesde: string,
  fechaHasta: string,
): Promise<PeriodServiceReportResponse> {
  try {
    const { data } = await axios.get<PeriodServiceReportResponse>(BASE, {
      params: { fecha_desde: fechaDesde, fecha_hasta: fechaHasta },
    });
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function downloadPeriodServicesReport(
  format: "pdf" | "excel",
  fechaDesde: string,
  fechaHasta: string,
): Promise<Blob> {
  try {
    const endpoint = format === "pdf" ? `${BASE}/export/pdf` : `${BASE}/export/excel`;
    const { data } = await axios.get<Blob>(endpoint, {
      params: { fecha_desde: fechaDesde, fecha_hasta: fechaHasta },
      responseType: "blob",
    });
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
