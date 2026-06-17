import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type {
  InventoryListResponse,
  MovimientoCreatePayload,
  MovimientoResponse,
  MovimientoListResponse,
} from "@schemas/inventory";

const INVENTARIO = "/inventario";

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo completar la operación de inventario.");
}

export async function listInventoryItems(soloActivos = true): Promise<InventoryListResponse> {
  try {
    const { data } = await axios.get<InventoryListResponse>(`${INVENTARIO}/articulos`, {
      params: { solo_activos: soloActivos },
    });
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      total: typeof data?.total === "number" ? data.total : 0,
    };
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function createMovimiento(payload: MovimientoCreatePayload): Promise<MovimientoResponse> {
  try {
    const { data } = await axios.post<MovimientoResponse>(`${INVENTARIO}/movimientos`, payload);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function listMovimientos(idArticulo?: number): Promise<MovimientoListResponse> {
  try {
    const { data } = await axios.get<MovimientoListResponse>(`${INVENTARIO}/movimientos`, {
      params: idArticulo ? { id_articulo: idArticulo } : undefined,
    });
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      total: typeof data?.total === "number" ? data.total : 0,
    };
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
