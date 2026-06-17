import axios from "@api/axios";
import { getUserFriendlyErrorMessage, MENSAJE_ERROR_GENERICO } from "@lib/userFriendlyError";
import type { BeneficiaryListRow } from "@schemas/beneficiaryList";
import { normalizeBeneficiaryListPayload } from "../utils/normalizeBeneficiaryListPayload";
import type { Patient } from "@schemas/patient";

export async function registerPatient(patient: Patient): Promise<void> {
  try {
    await axios.post("/beneficiary", patient);
  } catch (e) {
    throw new Error(getUserFriendlyErrorMessage(e, "No se pudo registrar al beneficiario."));
  }
}

export interface BeneficiaryBulkImportError {
  fila: number;
  campo: string;
  motivo: string;
}

export interface BeneficiaryBulkImportSummary {
  total_procesados: number;
  total_insertados: number;
  total_rechazados: number;
  nombre_archivo: string;
  reporte_errores_id?: string | null;
  reporte_errores_descarga?: string | null;
  errores: BeneficiaryBulkImportError[];
}

function beneficiaryListErrorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo cargar el listado de beneficiarios.");
}

export async function listBeneficiaries(): Promise<BeneficiaryListRow[]> {
  try {
    const { data } = await axios.get<unknown>("/beneficiaries");
    if (typeof data === "string" && data.trimStart().startsWith("<")) {
      throw new Error(MENSAJE_ERROR_GENERICO);
    }
    const rows = normalizeBeneficiaryListPayload(data);
    return rows.map((row) => {
      const r = row as BeneficiaryListRow;
      return {
        ...r,
        folio: Number(r.folio),
      };
    });
  } catch (e) {
    throw new Error(beneficiaryListErrorMessage(e));
  }
}

export async function importBeneficiariesCsv(file: File): Promise<BeneficiaryBulkImportSummary> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await axios.post<BeneficiaryBulkImportSummary>("/beneficiaries/import-csv", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  } catch (e) {
    throw new Error(getUserFriendlyErrorMessage(e, "No se pudo completar la carga masiva."));
  }
}

export async function downloadBeneficiaryImportErrorsCsv(reportId: string): Promise<Blob> {
  const { data } = await axios.get<Blob>(`/beneficiaries/imports/${reportId}/errors.csv`, {
    responseType: "blob",
  });
  return data;
}

export interface PreRegistroData {
  id_pre_registro: number;
  folio_pre_registro: string;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string | null;
  fecha_nacimiento: string;
  curp: string;
  estado_residencia: string | null;
  municipio_residencia: string | null;
  telefono: string | null;
  correo: string | null;
}

export const listarPreRegistros = async (): Promise<PreRegistroData[]> => {
  const { data } = await axios.get<PreRegistroData[]>("/preregistro");
  return data;
};

export const buscarPreRegistro = async (folio: string): Promise<PreRegistroData> => {
  const { data } = await axios.get<PreRegistroData>(`/preregistro/${folio}`);
  return data;
};
