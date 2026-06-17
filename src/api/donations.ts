import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type {
  CreateDonationPayload,
  DonationContribution,
  DonationListResponse,
} from "@schemas/donations";

const BASE = "/aportaciones-donativo";

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo completar la operación de donaciones.");
}

export async function createDonation(payload: CreateDonationPayload): Promise<DonationContribution> {
  try {
    const { data } = await axios.post<DonationContribution>(BASE, payload);
    return data;
  } catch (e) {
    throw new Error(
      getUserFriendlyErrorMessage(e, {
        fallback: "No se pudo registrar la donación.",
        conflicto: "Ya existe un fondo con ese nombre.",
      }),
    );
  }
}

export async function listDonationsByFund(idFondo: number): Promise<DonationListResponse> {
  try {
    const { data } = await axios.get<DonationListResponse>(BASE, { params: { id_fondo: idFondo } });
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      total_aportado: data?.total_aportado ?? "0",
      registros: typeof data?.registros === "number" ? data.registros : 0,
    };
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function anularDonation(
  idAportacion: number,
  motivo: string,
): Promise<DonationContribution> {
  try {
    const { data } = await axios.post<DonationContribution>(`${BASE}/${idAportacion}/anular`, {
      motivo,
    });
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
