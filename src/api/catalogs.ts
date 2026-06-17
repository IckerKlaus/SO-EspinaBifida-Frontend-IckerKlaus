import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type { TipoServicioCatalogItem } from "@schemas/catalog";

const BASE = "/catalogos/tipos-servicio";

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudieron cargar los catálogos.");
}

export async function listTiposServicio(): Promise<TipoServicioCatalogItem[]> {
  try {
    const { data } = await axios.get<TipoServicioCatalogItem[]>(BASE);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
