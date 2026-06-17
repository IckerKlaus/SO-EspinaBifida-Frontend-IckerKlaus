import { useEffect, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { useNavigate } from "react-router-dom";
import { Calendar, Loader2, XCircle } from "lucide-react";
import DocumentManager from "@components/DocumentManager";
import { listCitas } from "@api/appointments";
import { listProvidedServicesByBeneficiary } from "@api/providedServices";
import type { BeneficiaryListRow } from "@schemas/beneficiaryList";
import type { CitaOut } from "@schemas/appointments";
import { TIPO_SERVICIO_LABEL, type ProvidedServiceListItem, type TipoServicio } from "@schemas/providedServices";

interface ExpedienteModalProps {
  onClose: () => void;
  beneficiary: BeneficiaryListRow;
}

function initials(b: BeneficiaryListRow): string {
  return (
    (b.nombres?.[0] ?? "") + (b.apellido_paterno?.[0] ?? "")
  ).toUpperCase();
}

function fullName(b: BeneficiaryListRow): string {
  return [b.nombres, b.apellido_paterno, b.apellido_materno]
    .filter((x) => x && String(x).trim())
    .join(" ");
}

function labelTipo(raw: string | undefined): string {
  if (!raw) return "—";
  const k = raw as TipoServicio;
  return TIPO_SERVICIO_LABEL[k] ?? raw;
}

function importeCell(row: ProvidedServiceListItem): string {
  const v = row.importe ?? row.importe_total_linea;
  return v != null && String(v).trim() !== "" ? String(v) : "—";
}

function trimStr(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

function padecimientoDisplay(b: BeneficiaryListRow): string {
  if (trimStr(b.padecimiento)) return trimStr(b.padecimiento);
  const teb = trimStr(b.tipo_espina_bifida);
  if (teb) return teb.replace(/_/g, " ");
  return "";
}

function valvulaDisplay(b: BeneficiaryListRow): string {
  if (b.usa_valvula === "SI") return "Sí";
  if (b.usa_valvula === "NO") return "No";
  return trimStr(b.usa_valvula) || "—";
}

function ExpedienteField({
  label,
  value,
  valueClassName = "text-aebnl-text",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div>
      <div className="text-[11px] text-aebnl-text-muted font-semibold mb-0.5">{label}</div>
      <div className={`text-[13px] font-semibold break-words ${valueClassName}`}>{value}</div>
    </div>
  );
}

export default function ExpedienteModal({ onClose, beneficiary: b }: ExpedienteModalProps) {
  const navigate = useNavigate();
  const [srvLoading, setSrvLoading] = useState(true);
  const [srvError, setSrvError] = useState<string | null>(null);
  const [srvItems, setSrvItems] = useState<ProvidedServiceListItem[]>([]);
  const [srvTotal, setSrvTotal] = useState<string>("0");

  const [citasLoading, setCitasLoading] = useState(true);
  const [citasError, setCitasError] = useState<string | null>(null);
  const [citasItems, setCitasItems] = useState<CitaOut[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setSrvLoading(true);
      setSrvError(null);
      try {
        const data = await listProvidedServicesByBeneficiary(b.folio);
        if (!cancelled) {
          setSrvItems(data.items);
          setSrvTotal(data.importe_total);
        }
      } catch (e) {
        if (!cancelled) {
          setSrvItems([]);
          setSrvTotal("0");
          setSrvError(getUserFriendlyErrorMessage(e, "No se pudo cargar el historial de servicios."));
        }
      } finally {
        if (!cancelled) setSrvLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [b.folio]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setCitasLoading(true);
      setCitasError(null);
      try {
        const rows = await listCitas({ folio: b.folio });
        if (!cancelled) setCitasItems(rows);
      } catch (e) {
        if (!cancelled) {
          setCitasItems([]);
          setCitasError(getUserFriendlyErrorMessage(e, "No se pudieron cargar las citas."));
        }
      } finally {
        if (!cancelled) setCitasLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [b.folio]);

  return (
    <div className="modal-overlay p-10" onClick={onClose}>
      <div
        className="bg-aebnl-bg rounded-3xl w-full max-w-[1000px] h-full flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-8 py-5 bg-white border-b border-aebnl-border flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-aebnl-accent-soft flex items-center justify-center
                            text-xl text-aebnl-primary font-extrabold">
              {initials(b)}
            </div>
            <div>
              <div className="text-xl font-extrabold text-aebnl-primary">{fullName(b)}</div>
              <div className="text-[13px] text-aebnl-text-muted font-mono mt-0.5">{b.curp}</div>
            </div>
          </div>
          <button onClick={onClose} className="bg-transparent border-none cursor-pointer text-aebnl-text-muted">
            <XCircle size={28} />
          </button>
        </div>

        {/* Body */}
        <div className="p-8 overflow-auto flex-1 grid gap-6" style={{ gridTemplateColumns: "1fr 300px" }}>
          <div className="flex flex-col gap-6">
            {/* Clinical notes */}
            <div className="bg-white p-6 rounded-[20px] border-2 border-aebnl-border">
              <h3 className="text-base font-extrabold text-aebnl-primary mb-4">Notas Clínicas Recientes</h3>
              <div className="p-4 bg-aebnl-bg rounded-xl text-center text-sm text-aebnl-text-muted">
                No hay notas clínicas registradas.
              </div>
            </div>

            {/* Citas médicas */}
            <div className="bg-white p-6 rounded-[20px] border-2 border-aebnl-border">
              <h3 className="text-base font-extrabold text-aebnl-primary mb-4">Citas</h3>
              {citasLoading && (
                <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-4">
                  <Loader2 className="animate-spin" size={18} /> Cargando citas…
                </div>
              )}
              {!citasLoading && citasError && (
                <div className="p-4 bg-aebnl-bg rounded-xl text-sm text-aebnl-danger">{citasError}</div>
              )}
              {!citasLoading && !citasError && citasItems.length === 0 && (
                <div className="p-4 bg-aebnl-bg rounded-xl text-center text-sm text-aebnl-text-muted">
                  No hay citas registradas para este beneficiario.
                </div>
              )}
              {!citasLoading && !citasError && citasItems.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-aebnl-border">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-aebnl-bg text-aebnl-text-muted font-bold uppercase text-[11px]">
                      <tr>
                        <th className="px-3 py-2">Fecha</th>
                        <th className="px-3 py-2">Inicio</th>
                        <th className="px-3 py-2">Especialista</th>
                        <th className="px-3 py-2">Tipo</th>
                        <th className="px-3 py-2">Estatus</th>
                      </tr>
                    </thead>
                    <tbody>
                      {citasItems.slice(0, 20).map((c) => (
                        <tr key={c.id_cita} className="border-t border-aebnl-border">
                          <td className="px-3 py-2 font-mono whitespace-nowrap">{c.fecha_cita}</td>
                          <td className="px-3 py-2 font-mono text-[12px]">
                            {c.hora_inicio?.slice(0, 16)?.replace("T", " ") ?? "—"}
                          </td>
                          <td className="px-3 py-2">{c.nombre_especialista ?? `#${c.id_especialista}`}</td>
                          <td className="px-3 py-2">{c.descripcion_tipo_servicio ?? `#${c.id_tipo_servicio}`}</td>
                          <td className="px-3 py-2">{c.estatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {citasItems.length > 20 && (
                    <div className="px-3 py-2 text-[12px] text-aebnl-text-muted border-t border-aebnl-border">
                      Mostrando 20 de {citasItems.length}. Use la agenda para ver el historial completo.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* HU-07 — Servicios otorgados */}
            <div className="bg-white p-6 rounded-[20px] border-2 border-aebnl-border">
              <h3 className="text-base font-extrabold text-aebnl-primary mb-4">Servicios otorgados</h3>
              {srvLoading && (
                <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-4">
                  <Loader2 className="animate-spin" size={18} /> Cargando historial…
                </div>
              )}
              {!srvLoading && srvError && (
                <div className="p-4 bg-aebnl-bg rounded-xl text-sm text-aebnl-danger">{srvError}</div>
              )}
              {!srvLoading && !srvError && srvItems.length === 0 && (
                <div className="p-4 bg-aebnl-bg rounded-xl text-center text-sm text-aebnl-text-muted">
                  No hay servicios registrados para este expediente.
                </div>
              )}
              {!srvLoading && !srvError && srvItems.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-aebnl-border">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-aebnl-bg text-aebnl-text-muted font-bold uppercase text-[11px]">
                      <tr>
                        <th className="px-3 py-2">Fecha</th>
                        <th className="px-3 py-2">Tipo</th>
                        <th className="px-3 py-2">Concepto</th>
                        <th className="px-3 py-2 text-right">Cant.</th>
                        <th className="px-3 py-2 text-right">Importe</th>
                      </tr>
                    </thead>
                    <tbody>
                      {srvItems.map((row, i) => (
                        <tr key={row.id_servicio_otorgado ?? i} className="border-t border-aebnl-border">
                          <td className="px-3 py-2 whitespace-nowrap font-mono">
                            {row.fecha_servicio?.slice(0, 10) ?? "—"}
                          </td>
                          <td className="px-3 py-2">{labelTipo(row.tipo_servicio)}</td>
                          <td className="px-3 py-2">
                            {row.descripcion_articulo ?? row.clave_articulo ?? "—"}
                          </td>
                          <td className="px-3 py-2 text-right">{row.cantidad ?? "—"}</td>
                          <td className="px-3 py-2 text-right font-semibold">{importeCell(row)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="px-3 py-2 bg-aebnl-bg text-[13px] flex justify-between border-t border-aebnl-border">
                    <span className="text-aebnl-text-muted">Registros: {srvItems.length}</span>
                    <span className="font-extrabold text-aebnl-primary">Total: {srvTotal}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Documents — SCRUM-15 */}
            <DocumentManager folio={b.folio} />
          </div>

          {/* Sidebar info */}
          <div className="flex flex-col gap-5">
            <div className="bg-white p-6 rounded-[20px] border-2 border-aebnl-border flex flex-col gap-4">
              <div>
                <div className="text-[11px] text-aebnl-text-muted font-bold uppercase mb-3">
                  Diagnóstico principal
                </div>
                <div className="flex flex-col gap-3">
                  <ExpedienteField
                    label="Padecimiento"
                    value={padecimientoDisplay(b) || "Sin padecimiento registrado"}
                  />
                  <ExpedienteField label="¿Usa válvula?" value={valvulaDisplay(b)} />
                  <ExpedienteField label="Hospital de atención" value={trimStr(b.hospital) || "—"} />
                </div>
              </div>

              <div className="h-px bg-aebnl-border" />

              <div>
                <div className="text-[11px] text-aebnl-text-muted font-bold uppercase mb-3">
                  Información de contacto
                </div>
                <div className="flex flex-col gap-3">
                  <ExpedienteField label="Teléfono Celular" value={trimStr(b.tel_celular) || "—"} />
                  <ExpedienteField label="Teléfono Casa" value={trimStr(b.tel_casa) || "—"} />
                  <ExpedienteField
                    label="Correo electrónico"
                    value={trimStr(b.correo_electronico) || "—"}
                  />
                </div>
              </div>

              <div className="h-px bg-aebnl-border" />

              <ExpedienteField
                label="Tipo de sangre"
                value={trimStr(b.tipo_sangre) || "—"}
                valueClassName="text-aebnl-danger"
              />
            </div>

            <button
              type="button"
              className="btn-primary w-full justify-center"
              onClick={() =>
                navigate(
                  `/citas?folio=${encodeURIComponent(String(b.folio))}&curp=${encodeURIComponent(b.curp ?? "")}`,
                )
              }
            >
              <Calendar size={18} aria-hidden />
              Agendar cita
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
