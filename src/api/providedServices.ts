import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type {
  CreateProvidedServicePayload,
  ProvidedServiceArticle,
  ProvidedServiceCreateResponse,
  ProvidedServiceListResponse,
  TipoServicio,
} from "@schemas/providedServices";

const BASE = "/servicios-otorgados";

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo completar el registro del servicio.");
}

export async function fetchArticulosPorTipo(tipoServicio: TipoServicio): Promise<ProvidedServiceArticle[]> {
  try {
    const { data } = await axios.get<ProvidedServiceArticle[]>(`${BASE}/articulos`, {
      params: { tipo_servicio: tipoServicio },
    });
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function createProvidedService(
  payload: CreateProvidedServicePayload,
): Promise<ProvidedServiceCreateResponse> {
  try {
    const { data } = await axios.post<ProvidedServiceCreateResponse>(BASE, payload);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function listProvidedServicesByBeneficiary(
  folio: number,
): Promise<ProvidedServiceListResponse> {
  try {
    const { data } = await axios.get<ProvidedServiceListResponse>(
      `${BASE}/beneficiario/${folio}`,
    );
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      importe_total: data?.importe_total ?? "0",
      registros: typeof data?.registros === "number" ? data.registros : 0,
    };
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
