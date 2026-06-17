import { AGENT_BASE_URL } from "@constants/agent";
import { MENSAJE_ERROR_ASISTENTE, sanitizeUserFacingMessage } from "@lib/userFriendlyError";

export type AgentSsePayload =
  | { event: "thinking_delta"; delta: string }
  | { event: "answer_start" }
  | { event: "text_delta"; delta: string }
  | { event: "error"; message: string }
  | { event: "done"; stop_reason?: string }
  | {
      event: "tool_call";
      name: string;
      label?: string;
      tool_use_id?: string;
      input?: Record<string, unknown>;
    }
  | {
      event: "tool_result";
      name: string;
      label?: string;
      status: string;
      tool_use_id?: string;
      result?: string;
      summary?: string;
    };

/**
 * POST /api/v1/agent/stream (text/event-stream). Emits parsed JSON `data:` events.
 */
export async function streamAgentMessage(
  message: string,
  onPayload: (p: AgentSsePayload) => void,
  options?: { signal?: AbortSignal },
): Promise<void> {
  const res = await fetch(`${AGENT_BASE_URL}/api/v1/agent/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({ message }),
    signal: options?.signal,
  });

  if (!res.ok) {
    let detail = MENSAJE_ERROR_ASISTENTE;
    try {
      const j = (await res.json()) as { detail?: unknown };
      if (typeof j.detail === "string") {
        detail = sanitizeUserFacingMessage(j.detail, "No se pudo obtener respuesta del asistente.");
      }
    } catch {
      /* ignore */
    }
    onPayload({ event: "error", message: detail });
    onPayload({ event: "done", stop_reason: "error" });
    return;
  }

  const reader = res.body?.getReader();
  if (!reader) {
    onPayload({ event: "error", message: MENSAJE_ERROR_ASISTENTE });
    onPayload({ event: "done", stop_reason: "error" });
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";
      for (const block of parts) {
        for (const line of block.split("\n")) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) {
            continue;
          }
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr) {
            continue;
          }
          try {
            const obj = JSON.parse(jsonStr) as AgentSsePayload;
            onPayload(obj);
          } catch {
            /* ignore malformed chunk */
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
