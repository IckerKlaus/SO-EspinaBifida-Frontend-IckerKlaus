import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type { BitacoraListResponse, ListBitacoraParams } from "@schemas/bitacora";

const BASE = "/bitacora";

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo cargar la bitácora.");
}

export async function listBitacora(params?: ListBitacoraParams): Promise<BitacoraListResponse> {
  try {
    const { data } = await axios.get<BitacoraListResponse>(BASE, { params });
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      total: typeof data?.total === "number" ? data.total : 0,
    };
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
