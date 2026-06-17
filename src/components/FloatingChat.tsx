import { useCallback, useEffect, useRef, useState } from "react";
import {
  MessageCircle,
  Send,
  X,
  Loader2,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { streamAgentMessage, type AgentSsePayload } from "@api/agentStream";
import ChatMarkdown from "@components/ChatMarkdown";
import {
  getUserFriendlyErrorMessage,
  sanitizeUserFacingMessage,
} from "@lib/userFriendlyError";

type ThinkingStep =
  | { id: string; kind: "text"; content: string }
  | {
      id: string;
      kind: "tool";
      toolUseId: string;
      name: string;
      label: string;
      status: "running" | "success" | "error";
      summary?: string;
    };

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  thinkingSteps?: ThinkingStep[];
  thinkingExpanded?: boolean;
};

const TOOL_LABELS: Record<string, string> = {
  get_dashboard_schema: "Consultando esquema de la base de datos",
  run_dashboard_select: "Consultando datos del sistema",
  get_today_date: "Verificando la fecha actual",
};

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function toolLabel(name: string, label?: string): string {
  return label ?? TOOL_LABELS[name] ?? `Consultando: ${name}`;
}

function appendThinkingText(steps: ThinkingStep[], delta: string): ThinkingStep[] {
  const last = steps[steps.length - 1];
  if (last?.kind === "text") {
    return [...steps.slice(0, -1), { ...last, content: last.content + delta }];
  }
  return [...steps, { id: uid(), kind: "text", content: delta }];
}

function addToolCall(
  steps: ThinkingStep[],
  ev: Extract<AgentSsePayload, { event: "tool_call" }>,
): ThinkingStep[] {
  const toolUseId = ev.tool_use_id ?? uid();
  return [
    ...steps,
    {
      id: uid(),
      kind: "tool",
      toolUseId,
      name: ev.name,
      label: toolLabel(ev.name, ev.label),
      status: "running",
    },
  ];
}

function applyToolResult(
  steps: ThinkingStep[],
  ev: Extract<AgentSsePayload, { event: "tool_result" }>,
): ThinkingStep[] {
  const toolUseId = ev.tool_use_id;
  return steps.map((step) => {
    if (step.kind !== "tool") {
      return step;
    }
    const matches = toolUseId ? step.toolUseId === toolUseId : step.name === ev.name;
    if (!matches || step.status !== "running") {
      return step;
    }
    return {
      ...step,
      status: ev.status === "success" ? "success" : "error",
      summary: ev.summary ?? ev.result,
    };
  });
}

function applyAgentEvent(message: ChatMessage, ev: AgentSsePayload): ChatMessage {
  const steps = message.thinkingSteps ?? [];

  if (ev.event === "thinking_delta" && ev.delta) {
    return {
      ...message,
      thinkingSteps: appendThinkingText(steps, ev.delta),
    };
  }

  if (ev.event === "tool_call") {
    return {
      ...message,
      thinkingSteps: addToolCall(steps, ev),
    };
  }

  if (ev.event === "tool_result") {
    return {
      ...message,
      thinkingSteps: applyToolResult(steps, ev),
    };
  }

  if (ev.event === "answer_start") {
    return message;
  }

  if (ev.event === "text_delta" && ev.delta) {
    return {
      ...message,
      content: message.content + ev.delta,
    };
  }

  if (ev.event === "error") {
    const friendly = sanitizeUserFacingMessage(ev.message, "No se pudo obtener respuesta del asistente.");
    return {
      ...message,
      content: message.content ? `${message.content}\n\n— ${friendly}` : friendly,
      streaming: false,
    };
  }

  if (ev.event === "done") {
    return {
      ...message,
      streaming: false,
    };
  }

  return message;
}

function ThinkingPanel({
  steps,
  expanded,
  streaming,
  onToggle,
}: {
  steps: ThinkingStep[];
  expanded: boolean;
  streaming: boolean;
  onToggle: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && expanded) {
      el.scrollTop = el.scrollHeight;
    }
  }, [steps, expanded]);

  return (
    <div className="mb-2 rounded-xl border border-aebnl-border/80 bg-aebnl-bg/60">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] font-semibold text-aebnl-text-muted transition-colors hover:text-aebnl-text"
      >
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
        />
        <span className="flex-1">
          {streaming ? "Consultando información…" : "Ver proceso de consulta"}
        </span>
        <span className="rounded-full bg-aebnl-primary/10 px-2 py-0.5 text-[10px] font-bold text-aebnl-primary">
          {steps.length}
        </span>
      </button>

      {expanded && (
        <div
          ref={scrollRef}
          className="max-h-32 space-y-2 overflow-y-auto border-t border-aebnl-border/60 px-3 py-2"
        >
          {steps.map((step) =>
            step.kind === "text" ? (
              <p
                key={step.id}
                className="text-[11px] leading-relaxed text-aebnl-text-muted italic"
              >
                {step.content.trim()}
              </p>
            ) : (
              <div key={step.id} className="flex gap-2 text-[11px] leading-snug">
                <span className="mt-0.5 shrink-0">
                  {step.status === "running" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-aebnl-primary" />
                  ) : step.status === "success" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 text-red-500" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-aebnl-text">{step.label}</p>
                  {step.summary ? (
                    <p className="mt-0.5 line-clamp-3 text-aebnl-text-muted">{step.summary}</p>
                  ) : null}
                </div>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}

export default function FloatingChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) {
      return;
    }
    setInput("");
    const userId = uid();
    const assistantId = uid();
    setMessages([
      { id: userId, role: "user", content: text },
      {
        id: assistantId,
        role: "assistant",
        content: "",
        streaming: true,
        thinkingSteps: [],
        thinkingExpanded: false,
      },
    ]);
    setSending(true);
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      await streamAgentMessage(
        text,
        (ev) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? applyAgentEvent(m, ev) : m,
            ),
          );
        },
        { signal: abortRef.current.signal },
      );
    } catch (e) {
      const msg =
        e instanceof Error && e.name === "AbortError"
          ? "Envío cancelado."
          : getUserFriendlyErrorMessage(e, "No se pudo obtener respuesta del asistente.");
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: m.content ? `${m.content}\n\n— ${msg}` : msg, streaming: false }
            : m,
        ),
      );
    } finally {
      setSending(false);
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m)),
      );
    }
  }, [input, sending]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  const closeChat = () => {
    abortRef.current?.abort();
    setOpen(false);
    setMessages([]);
    setSending(false);
  };

  return (
    <div className="floating-chat-root flex flex-col items-end gap-3">
      {open && (
        <div
          className="pointer-events-auto flex max-h-[min(560px,72vh)] w-[min(100vw-2rem,400px)] flex-col overflow-hidden rounded-[20px] border-2 border-aebnl-border bg-aebnl-card shadow-[0_12px_40px_rgba(0,60,100,0.18)]"
          style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif' }}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-aebnl-primary px-4 py-3 text-white">
            <div>
              <p className="text-[15px] font-bold leading-tight">Asistente AEBNL</p>
              <p className="text-[11px] font-medium text-white/80">
                Apoyo informativo sobre la plataforma
              </p>
            </div>
            <button
              type="button"
              onClick={closeChat}
              className="rounded-full p-1.5 text-white/90 transition-colors hover:bg-white/10"
              aria-label="Cerrar chat"
            >
              <X size={20} />
            </button>
          </div>

          <div
            ref={listRef}
            className="min-h-[200px] flex-1 space-y-3 overflow-y-auto bg-aebnl-bg/80 p-4"
          >
            {messages.length === 0 && (
              <p className="rounded-2xl border border-aebnl-border bg-white px-4 py-3 text-[13px] leading-relaxed text-aebnl-text-muted">
                Hola. Puedo orientarte sobre el uso del sistema y responder dudas generales
                relacionadas con el apoyo a personas con espina bífida. Escribe tu mensaje abajo.
              </p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[88%] rounded-2xl rounded-br-md bg-aebnl-primary px-3.5 py-2.5 text-[13px] leading-relaxed text-white"
                      : "max-w-[88%] rounded-2xl rounded-bl-md border border-aebnl-border bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-aebnl-text"
                  }
                >
                  {m.role === "assistant" ? (
                    <>
                      {(m.thinkingSteps?.length ?? 0) > 0 ? (
                        <ThinkingPanel
                          steps={m.thinkingSteps ?? []}
                          expanded={m.thinkingExpanded ?? false}
                          streaming={Boolean(m.streaming && !m.content)}
                          onToggle={() =>
                            setMessages((prev) =>
                              prev.map((msg) =>
                                msg.id === m.id
                                  ? {
                                      ...msg,
                                      thinkingExpanded: !(msg.thinkingExpanded ?? false),
                                    }
                                  : msg,
                              ),
                            )
                          }
                        />
                      ) : null}
                      {m.content ? (
                        <ChatMarkdown content={m.content} />
                      ) : m.streaming ? (
                        <span className="inline-flex items-center gap-2 text-aebnl-text-muted">
                          <Loader2 className="h-4 w-4 animate-spin text-aebnl-primary" />
                          {(m.thinkingSteps?.length ?? 0) > 0
                            ? "Preparando respuesta…"
                            : "Pensando…"}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="shrink-0 border-t border-aebnl-border bg-white p-3">
            <p className="mb-2 text-center text-[11px] font-medium text-aebnl-text-muted">
              Cada mensaje se envía de forma independiente. No se guarda el historial.
            </p>
            <div className="flex gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Escribe un mensaje…"
                rows={2}
                disabled={sending}
                className="input min-h-[44px] resize-none py-2.5 text-[13px] leading-snug disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => void send()}
                disabled={sending || !input.trim()}
                className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[20px] bg-aebnl-gold text-aebnl-primary shadow-sm transition-colors hover:bg-aebnl-gold-hover disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Enviar"
              >
                {sending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Send className="h-5 w-5" strokeWidth={2.25} />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => (open ? closeChat() : setOpen(true))}
        className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-aebnl-primary text-white shadow-[0_8px_24px_rgba(0,60,100,0.35)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
        style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif' }}
        aria-expanded={open}
        aria-label={open ? "Ocultar asistente" : "Abrir asistente"}
      >
        {open ? <X size={26} /> : <MessageCircle size={26} strokeWidth={2} />}
      </button>
    </div>
  );
}
