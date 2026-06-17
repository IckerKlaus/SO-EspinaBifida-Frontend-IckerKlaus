import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type { EstadisticasResumen } from "@schemas/statistics";

const BASE = "/estadisticas";

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudieron cargar las estadísticas.");
}

export type EstadisticasQuery = {
  fecha_desde?: string;
  fecha_hasta?: string;
  id_estado_residencia?: number;
  ciudad?: string;
};

export async function fetchEstadisticasResumen(params?: EstadisticasQuery): Promise<EstadisticasResumen> {
  try {
    const { data } = await axios.get<EstadisticasResumen>(`${BASE}/resumen`, {
      params: {
        fecha_desde: params?.fecha_desde,
        fecha_hasta: params?.fecha_hasta,
        id_estado_residencia: params?.id_estado_residencia,
        ciudad: params?.ciudad,
      },
    });
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function fetchMunicipiosCiudad(idEstado: number | undefined): Promise<string[]> {
  try {
    const { data } = await axios.get<string[]>(`${BASE}/municipios`, {
      params: { id_estado_residencia: idEstado },
    });
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function downloadEstadisticasExport(
  format: "pdf" | "xlsx",
  params?: EstadisticasQuery,
): Promise<{ blob: Blob; filename: string }> {
  const path = format === "pdf" ? `${BASE}/export.pdf` : `${BASE}/export.xlsx`;
  try {
    const res = await axios.get(path, {
      params: {
        fecha_desde: params?.fecha_desde,
        fecha_hasta: params?.fecha_hasta,
        id_estado_residencia: params?.id_estado_residencia,
        ciudad: params?.ciudad,
      },
      responseType: "blob",
    });
    const cd = res.headers["content-disposition"] as string | undefined;
    let filename = `estadisticas_aebnl.${format === "pdf" ? "pdf" : "xlsx"}`;
    if (cd) {
      const m = /filename="?([^";]+)"?/i.exec(cd);
      if (m?.[1]) filename = m[1].trim();
    }
    return { blob: res.data as Blob, filename };
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
