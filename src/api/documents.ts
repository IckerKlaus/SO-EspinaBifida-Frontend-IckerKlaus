import axios from "@api/axios";
import { DEFAULT_BACKEND_API_BASE } from "@constants/envDefaults";

export interface DocumentItem {
  id_documento: number;
  id_tipo_documento: number;
  tipo_descripcion: string;
  nombre_original: string;
  tamano_bytes: number;
  fecha_carga: string;
}

export async function listDocuments(folio: number): Promise<DocumentItem[]> {
  const res = await axios.get(`/documents/beneficiario/${folio}`);
  return res.data;
}

export async function uploadDocument(
  folio: number,
  idTipoDocumento: number,
  file: File,
): Promise<DocumentItem> {
  const formData = new FormData();
  formData.append("id_tipo_documento", String(idTipoDocumento));
  formData.append("file", file);
  const res = await axios.post(`/documents/beneficiario/${folio}`, formData);
  return res.data;
}

export function getDownloadUrl(idDocumento: number): string {
  const baseUrl = import.meta.env.VITE_BACKEND_URL || DEFAULT_BACKEND_API_BASE;
  return `${baseUrl}/documents/download/${idDocumento}`;
}

export async function deleteDocument(idDocumento: number): Promise<void> {
  await axios.delete(`/documents/${idDocumento}`);
}
