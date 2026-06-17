import { isAxiosError } from "axios";
import axios from "@api/axios";
import { getMessageFromApiDetail, getUserFriendlyErrorMessage } from "@lib/userFriendlyError";

const BASE = "/auth";

export type UsuarioMe = {
  id_usuario: number;
  correo: string;
  nombre_completo: string;
};

export type LoginResponse = {
  mensaje: string;
  usuario: UsuarioMe;
  access_token?: string;
};

const CREDENCIALES_INCOMPLETAS =
  "Escribe el correo electrónico y la contraseña. Si alguno falta o está incompleto, revisa lo que capturaste e inténtalo de nuevo.";

function detailToUserMessage(detail: unknown): string | null {
  if (typeof detail === "string") {
    return getMessageFromApiDetail(detail, "");
  }
  if (!Array.isArray(detail)) {
    return null;
  }
  const credTooShort = detail.some((item) => {
    if (!item || typeof item !== "object") return false;
    const o = item as { type?: string; loc?: unknown[] };
    if (o.type !== "string_too_short" || !Array.isArray(o.loc)) return false;
    const loc = o.loc.join(".");
    return loc.includes("correo") || loc.includes("contrasena");
  });
  if (credTooShort) {
    return CREDENCIALES_INCOMPLETAS;
  }
  return null;
}

function errorMessage(e: unknown): string {
  if (isAxiosError(e) && e.response?.data && typeof e.response.data === "object" && "detail" in e.response.data) {
    const d = (e.response.data as { detail?: unknown }).detail;
    const friendly = detailToUserMessage(d);
    if (friendly) return friendly;
  }
  return getUserFriendlyErrorMessage(e, "No se pudo iniciar sesión. Revisa correo y contraseña o inténtalo de nuevo.");
}

export async function login(correo: string, contrasena: string): Promise<LoginResponse> {
  try {
    const { data } = await axios.post<LoginResponse>(`${BASE}/login`, { correo, contrasena });
    return data;
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function logout(): Promise<void> {
  try {
    await axios.post(`${BASE}/logout`);
  } catch {
    /* ignore */
  }
}

export async function fetchMe(): Promise<UsuarioMe> {
  const { data } = await axios.get<UsuarioMe>(`${BASE}/me`);
  return data;
}
