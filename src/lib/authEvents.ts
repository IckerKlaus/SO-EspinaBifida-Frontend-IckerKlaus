/** Evento global cuando el API responde 401 (sesión expirada o no autenticado). */
export const AUTH_SESSION_EXPIRED_EVENT = "aebnl:session-expired";

export function dispatchSessionExpired(): void {
  window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT));
}

const STORAGE_KEY = "aebnl_access_token";

export function setStoredAccessToken(token: string | null): void {
  if (token) {
    sessionStorage.setItem(STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(STORAGE_KEY);
  }
}

export function getStoredAccessToken(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
