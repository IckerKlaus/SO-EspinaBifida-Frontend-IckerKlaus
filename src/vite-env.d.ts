/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BACKEND_URL?: string;
  readonly VITE_API_BASE_URL?: string;
  /** Si el API principal devuelve 404, se intenta esta base (ej. http://127.0.0.1:8000). */
  readonly VITE_API_FALLBACK_URL?: string;
  /** Microservicio del asistente (Bedrock SSE), ej. http://localhost:8001 */
  readonly VITE_AGENT_BASE_URL?: string;

}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
