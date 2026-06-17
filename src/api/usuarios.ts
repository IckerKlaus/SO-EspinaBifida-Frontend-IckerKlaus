import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";

const BASE = "/usuarios";

export type UsuarioListItem = {
  id_usuario: number;
  correo: string;
  nombre_completo: string;
};

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo cargar la lista de usuarios.");
}

export async function listUsuarios(): Promise<UsuarioListItem[]> {
  try {
    const { data } = await axios.get<UsuarioListItem[]>(BASE);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
