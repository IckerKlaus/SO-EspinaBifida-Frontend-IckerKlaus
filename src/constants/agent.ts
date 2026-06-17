/** Microservicio Bedrock (SSE). Prioridad: .env → mismo host que API en :8001 en local. */
const raw = import.meta.env.VITE_AGENT_BASE_URL?.trim();

function defaultAgentBase(): string {
  try {
    const api = import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:8000";
    const u = new URL(api);
    u.port = "8001";
    return u.origin;
  } catch {
    return "http://localhost:8001";
  }
}

export const AGENT_BASE_URL = (raw || defaultAgentBase()).replace(/\/$/, "");
