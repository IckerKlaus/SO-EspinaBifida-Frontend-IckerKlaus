import { isAxiosError } from "axios";

export const MENSAJE_CONTACTAR_ADMIN =
  "Si el error persiste, contacta al administrador.";

function withAdminHint(message: string): string {
  const t = message.trim();
  if (!t) return MENSAJE_ERROR_GENERICO;
  if (/contacta al administrador/i.test(t)) return t;
  const base = t.replace(/\.\s*$/, "");
  return `${base}. ${MENSAJE_CONTACTAR_ADMIN}`;
}

/** Sin conexión o el sistema no respondió. */
export const MENSAJE_SIN_CONEXION = withAdminHint(
  "No pudimos procesar tu solicitud en este momento. Revisa tu conexión e inténtalo de nuevo.",
);

/** Cuando no hay un mensaje más específico. */
export const MENSAJE_ERROR_GENERICO = withAdminHint(
  "Algo salió mal. Inténtalo de nuevo en unos momentos.",
);

/** Errores del asistente virtual (chat). */
export const MENSAJE_ERROR_ASISTENTE = withAdminHint(
  "No se pudo obtener respuesta del asistente. Inténtalo de nuevo en unos momentos.",
);

const TECHNICAL_PATTERN =
  /\b(api|axios|backend|fetch|network|err_|json|html|vite_|servidor|conectar|timeout|cors|failed|internal server|sse|stream|bedrock|microservicio|status\s*\(|request failed|unauthorized|forbidden|not found)\b/i;

const TECHNICAL_STATUS_PATTERN = /^error\s+\d{3}\b/i;

export type UserFriendlyErrorOptions = {
  fallback?: string;
  sinConexion?: string;
  /** Mensaje cuando el servidor responde 409 (conflicto). */
  conflicto?: string;
};

function isTechnicalMessage(msg: string): boolean {
  const t = msg.trim();
  if (!t) return true;
  return TECHNICAL_PATTERN.test(t) || TECHNICAL_STATUS_PATTERN.test(t);
}

/** Convierte texto crudo (p. ej. del backend o fetch) en mensaje apto para mostrar al usuario. */
export function sanitizeUserFacingMessage(msg: string, fallback?: string): string {
  const t = msg.trim();
  if (!t || isTechnicalMessage(t)) {
    return fallback ? withAdminHint(fallback) : MENSAJE_ERROR_GENERICO;
  }
  return t;
}

export function getMessageFromApiDetail(detail: unknown, fallback: string): string {
  return detailToMessage(detail) ?? fallback;
}

function detailToMessage(detail: unknown): string | null {
  if (typeof detail === "string") {
    const t = detail.trim();
    return t && !isTechnicalMessage(t) ? t : null;
  }
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const o = item as { msg?: unknown; message?: unknown };
        if (typeof o.msg === "string" && o.msg.trim()) return o.msg.trim();
        if (typeof o.message === "string" && o.message.trim()) return o.message.trim();
        return null;
      })
      .filter((p): p is string => Boolean(p && !isTechnicalMessage(p)));
    if (parts.length > 0) return parts.join(". ");
  }
  if (detail && typeof detail === "object" && "message" in detail) {
    const msg = String((detail as { message: unknown }).message).trim();
    return msg && !isTechnicalMessage(msg) ? msg : null;
  }
  return null;
}

function statusToMessage(status: number, fallback: string): string {
  if (status === 400 || status === 422) {
    return "Revisa los datos capturados e inténtalo de nuevo.";
  }
  if (status === 401) {
    return "Tu sesión expiró o no tienes acceso. Vuelve a iniciar sesión.";
  }
  if (status === 403) {
    return "No tienes permiso para realizar esta acción.";
  }
  if (status === 404) {
    return "No encontramos la información solicitada.";
  }
  if (status >= 500) {
    return withAdminHint("El sistema no está disponible en este momento. Inténtalo más tarde.");
  }
  return withAdminHint(fallback);
}

export async function detailFromResponseData(data: unknown): Promise<string | null> {
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      if (text.startsWith("{")) {
        const j = JSON.parse(text) as { detail?: unknown };
        return detailToMessage(j.detail);
      }
    } catch {
      return null;
    }
    return null;
  }
  if (data && typeof data === "object" && "detail" in data) {
    return detailToMessage((data as { detail: unknown }).detail);
  }
  return null;
}

export function getUserFriendlyErrorMessage(
  e: unknown,
  options?: UserFriendlyErrorOptions | string,
): string {
  const opts: UserFriendlyErrorOptions =
    typeof options === "string" ? { fallback: options } : (options ?? {});
  const rawFallback = opts.fallback ?? "Algo salió mal. Inténtalo de nuevo en unos momentos.";
  const fallback = withAdminHint(rawFallback);
  const sinConexion = opts.sinConexion ?? MENSAJE_SIN_CONEXION;

  if (isAxiosError(e)) {
    if (e.code === "ERR_NETWORK" || e.message === "Network Error" || !e.response) {
      return sinConexion;
    }
    const status = e.response.status;
    if (status === 409 && opts.conflicto) {
      return opts.conflicto;
    }
    const fromData = detailToMessage(
      e.response.data && typeof e.response.data === "object" && "detail" in e.response.data
        ? (e.response.data as { detail: unknown }).detail
        : e.response.data,
    );
    if (fromData) return fromData;
    return statusToMessage(status, rawFallback);
  }

  if (e instanceof Error) {
    const msg = e.message.trim();
    if (msg && !isTechnicalMessage(msg)) return msg;
  }

  return fallback;
}

export function toUserFacingError(
  e: unknown,
  options?: UserFriendlyErrorOptions | string,
): Error {
  return new Error(getUserFriendlyErrorMessage(e, options));
}
