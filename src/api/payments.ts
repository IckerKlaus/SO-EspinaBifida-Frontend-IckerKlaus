import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type {
  AdjustmentCreatePayload,
  AdjustmentResponse,
  CreatePaymentPayload,
  CuotaPendienteResponse,
  DonationFund,
  DonationFundCreatePayload,
  DonationFundUpdatePayload,
  PaymentListParams,
  PaymentListResponse,
  PaymentResponse,
} from "@schemas/payments";

const PAGOS = "/pagos";
const FONDOS = "/fondos-donativo";

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo completar la operación de pagos.");
}

export async function listDonationFunds(soloActivos = true): Promise<DonationFund[]> {
  try {
    const { data } = await axios.get<DonationFund[]>(FONDOS, {
      params: { solo_activos: soloActivos },
    });
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function createDonationFund(payload: DonationFundCreatePayload): Promise<DonationFund> {
  try {
    const { data } = await axios.post<DonationFund>(FONDOS, payload);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function updateDonationFund(
  id: number,
  payload: DonationFundUpdatePayload,
): Promise<DonationFund> {
  try {
    const { data } = await axios.patch<DonationFund>(`${FONDOS}/${id}`, payload);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function createPayment(payload: CreatePaymentPayload): Promise<PaymentResponse> {
  try {
    const { data } = await axios.post<PaymentResponse>(PAGOS, payload);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function listPayments(params?: PaymentListParams): Promise<PaymentListResponse> {
  try {
    const { data } = await axios.get<PaymentListResponse>(PAGOS, { params });
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      total_monto: data?.total_monto ?? "0",
      total_donativo: data?.total_donativo ?? "0",
      registros: typeof data?.registros === "number" ? data.registros : 0,
    };
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function getPayment(id: number): Promise<PaymentResponse> {
  try {
    const { data } = await axios.get<PaymentResponse>(`${PAGOS}/${id}`);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function createAdjustment(
  idPago: number,
  payload: AdjustmentCreatePayload,
): Promise<AdjustmentResponse> {
  try {
    const { data } = await axios.post<AdjustmentResponse>(`${PAGOS}/${idPago}/ajustes`, payload);
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function listAdjustments(idPago: number): Promise<AdjustmentResponse[]> {
  try {
    const { data } = await axios.get<AdjustmentResponse[]>(`${PAGOS}/${idPago}/ajustes`);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function listCuotasPendientes(folio?: number): Promise<CuotaPendienteResponse> {
  try {
    const { data } = await axios.get<CuotaPendienteResponse>(`${PAGOS}/alertas/cuota-pendiente`, {
      params: folio != null ? { folio } : undefined,
    });
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      total_saldo_pendiente: data?.total_saldo_pendiente ?? "0",
      registros: typeof data?.registros === "number" ? data.registros : 0,
    };
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
