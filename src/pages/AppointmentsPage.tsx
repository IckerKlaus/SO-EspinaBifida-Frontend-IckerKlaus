import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { useSearchParams } from "react-router-dom";
import { Calendar, ChevronLeft, ChevronRight, Check, Loader2, Pencil, Plus, RefreshCw, X } from "lucide-react";
import StatsCard from "@components/StatsCard";
import DisponibilidadTab from "@components/appointments/DisponibilidadTab";
import CitaHorarioPicker, { useCitaHorarioDefaults } from "@components/appointments/CitaHorarioPicker";
import CalendarView from "@components/appointments/CalendarView";
import CitasTipoServicioLeyenda from "@components/appointments/CitasTipoServicioLeyenda";
import TipoServicioColorLabel from "@components/appointments/TipoServicioColorLabel";
import { DURACION_CITA_DEFAULT, isoDateLocal, slotStartToIso } from "@lib/appointmentSlots";
import CitaDetalleModal from "@components/appointments/CitaDetalleModal";
import { listTiposServicio } from "@api/catalogs";
import {
  cancelarCita,
  completarCita,
  createCita,
  listCitas,
  reprogramarCita,
} from "@api/appointments";
import { listEspecialistas } from "@api/specialists";
import { listBeneficiaries } from "@api/patient";
import SearchableSelect from "@components/SearchableSelect";
import type { CitaEstatus, CitaOut } from "@schemas/appointments";
import { AppointmentConflictError } from "@schemas/appointments";
import type { EspecialistaListItem } from "@schemas/specialists";
import { beneficiarioFullName } from "@lib/beneficiaryName";
import type { BeneficiaryListRow } from "@schemas/beneficiaryList";
import type { TipoServicioCatalogItem } from "@schemas/catalog";

const viewModes = ["Lista", "Día", "Semana", "Mes"] as const;

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function startOfWeek(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(x, diff);
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

function labelEstatus(e: string): string {
  if (e === "PROGRAMADA") return "Programada";
  if (e === "COMPLETADA") return "Completada";
  if (e === "CANCELADA") return "Cancelada";
  return e;
}

function fmtHora(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(11, 16);
    return d.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
  } catch {
    return iso;
  }
}

export default function AppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const mainTab = searchParams.get("tab") === "disponibilidad" ? "disponibilidad" : "agenda";

  const [calendarView, setCalendarView] = useState<(typeof viewModes)[number]>("Lista");
  const [fechaDesde, setFechaDesde] = useState(() => isoDate(new Date()));
  const [fechaHasta, setFechaHasta] = useState(() => isoDate(addDays(new Date(), 14)));
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [idEspecialista, setIdEspecialista] = useState<number | "">("");
  const [idTipoServicio, setIdTipoServicio] = useState<number | "">("");
  const [estatus, setEstatus] = useState<CitaEstatus | "">("");
  const [citaDetalle, setCitaDetalle] = useState<CitaOut | null>(null);

  const [citas, setCitas] = useState<CitaOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [especialistas, setEspecialistas] = useState<EspecialistaListItem[]>([]);
  const [beneficiarios, setBeneficiarios] = useState<BeneficiaryListRow[]>([]);
  const [tipos, setTipos] = useState<TipoServicioCatalogItem[]>([]);
  const openedFromQuery = useRef(false);

  const [modalNueva, setModalNueva] = useState(false);
  const [modalRepo, setModalRepo] = useState<CitaOut | null>(null);
  const [modalCancel, setModalCancel] = useState<CitaOut | null>(null);

  const preFolio = searchParams.get("folio");
  const preCurp = searchParams.get("curp");

  const loadRefs = useCallback(async () => {
    const [esp, t, benef] = await Promise.all([
      listEspecialistas(true),
      listTiposServicio(),
      listBeneficiaries().catch(() => [] as BeneficiaryListRow[]),
    ]);
    setEspecialistas(esp);
    setTipos(t);
    setBeneficiarios(benef);
  }, []);

  const loadCitas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof listCitas>[0] = {
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
      };
      if (idEspecialista !== "") params.id_especialista = Number(idEspecialista);
      if (idTipoServicio !== "") params.id_tipo_servicio = Number(idTipoServicio);
      if (estatus) params.estatus = estatus;
      const data = await listCitas(params);
      setCitas(data);
    } catch (e) {
      setCitas([]);
      setError(getUserFriendlyErrorMessage(e, "No se pudieron cargar las citas."));
    } finally {
      setLoading(false);
    }
  }, [fechaDesde, fechaHasta, idEspecialista, idTipoServicio, estatus]);

  useEffect(() => {
    if (calendarView === "Día") {
      const d = isoDate(anchorDate);
      setFechaDesde(d);
      setFechaHasta(d);
    } else if (calendarView === "Semana") {
      const sow = startOfWeek(anchorDate);
      setFechaDesde(isoDate(sow));
      setFechaHasta(isoDate(addDays(sow, 6)));
    } else if (calendarView === "Mes") {
      setFechaDesde(isoDate(startOfMonth(anchorDate)));
      setFechaHasta(isoDate(endOfMonth(anchorDate)));
    }
  }, [calendarView, anchorDate]);

  function shiftAnchor(direction: -1 | 1) {
    setAnchorDate((prev) => {
      if (calendarView === "Día") return addDays(prev, direction);
      if (calendarView === "Semana") return addDays(prev, 7 * direction);
      if (calendarView === "Mes") {
        return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
      }
      return prev;
    });
  }

  const anchorLabel = useMemo(() => {
    if (calendarView === "Día") {
      return anchorDate.toLocaleDateString(undefined, { dateStyle: "full" });
    }
    if (calendarView === "Semana") {
      const sow = startOfWeek(anchorDate);
      const eow = addDays(sow, 6);
      return `${sow.toLocaleDateString(undefined, { day: "numeric", month: "short" })} – ${eow.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
    }
    if (calendarView === "Mes") {
      return anchorDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    }
    return "";
  }, [calendarView, anchorDate]);

  useEffect(() => {
    loadRefs().catch((e) => setError(getUserFriendlyErrorMessage(e, "No se pudieron cargar los catálogos.")));
  }, [loadRefs]);

  useEffect(() => {
    if (openedFromQuery.current) return;
    if ((preFolio || preCurp) && especialistas.length > 0 && tipos.length > 0) {
      openedFromQuery.current = true;
      setModalNueva(true);
    }
  }, [preFolio, preCurp, especialistas.length, tipos.length]);

  useEffect(() => {
    if (mainTab === "agenda") loadCitas();
  }, [mainTab, loadCitas]);


  const stats = useMemo(() => {
    const today = isoDate(new Date());
    const hoy = citas.filter((c) => c.fecha_cita === today).length;
    const programadas = citas.filter((c) => c.estatus === "PROGRAMADA").length;
    const completadas = citas.filter((c) => c.estatus === "COMPLETADA").length;
    const canceladas = citas.filter((c) => c.estatus === "CANCELADA").length;
    return { hoy, programadas, completadas, canceladas };
  }, [citas]);

  function setMainTab(tab: "agenda" | "disponibilidad") {
    const next = new URLSearchParams(searchParams);
    if (tab === "disponibilidad") next.set("tab", "disponibilidad");
    else next.delete("tab");
    setSearchParams(next);
  }

  return (
    <div className="w-full">
      <div className="flex gap-2 mb-6 border-b-2 border-aebnl-border pb-2">
        <button
          type="button"
          className={`px-4 py-2 rounded-xl text-[13px] font-bold ${
            mainTab === "agenda" ? "bg-aebnl-primary text-white" : "text-aebnl-text-muted"
          }`}
          onClick={() => setMainTab("agenda")}
        >
          Agenda
        </button>
        <button
          type="button"
          className={`px-4 py-2 rounded-xl text-[13px] font-bold ${
            mainTab === "disponibilidad" ? "bg-aebnl-primary text-white" : "text-aebnl-text-muted"
          }`}
          onClick={() => setMainTab("disponibilidad")}
        >
          Disponibilidad
        </button>
      </div>

      {mainTab === "disponibilidad" ? (
        <DisponibilidadTab />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <StatsCard label="Citas hoy" value={stats.hoy} accentColor="border-l-aebnl-primary" />
            <StatsCard label="Programadas (rango)" value={stats.programadas} accentColor="border-l-aebnl-primary-light" />
            <StatsCard label="Completadas (rango)" value={stats.completadas} accentColor="border-l-aebnl-success" />
            <StatsCard label="Canceladas (rango)" value={stats.canceladas} accentColor="border-l-aebnl-danger" />
          </div>

          <div className="card mb-4">
            <div className="card-header">
              <span className="card-title">Filtros</span>
              <button
                type="button"
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-white font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50 shrink-0"
                onClick={loadCitas}
                disabled={loading}
              >
                {loading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                Actualizar
              </button>
            </div>
            <div className="p-4 flex flex-wrap gap-3 items-end">
              <div>
                <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Desde</label>
                <input
                  type="date"
                  className="border-2 border-aebnl-border rounded-xl px-3 py-2 text-[13px]"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Hasta</label>
                <input
                  type="date"
                  className="border-2 border-aebnl-border rounded-xl px-3 py-2 text-[13px]"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Especialista</label>
                <SearchableSelect<EspecialistaListItem>
                  className="min-w-[220px] text-[13px]"
                  items={especialistas}
                  value={idEspecialista === "" ? null : idEspecialista}
                  onChange={(v) => setIdEspecialista(v == null ? "" : Number(v))}
                  getKey={(s) => s.id_especialista}
                  getLabel={(s) => s.nombre}
                  getSublabel={(s) => s.especialidad ?? null}
                  getSearchText={(s) => `${s.nombre} ${s.especialidad ?? ""}`}
                  placeholder="Todos"
                  emptyText="Sin especialistas."
                  allowClear
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Tipo de servicio</label>
                <select
                  className="border-2 border-aebnl-border rounded-xl px-3 py-2 text-[13px] min-w-[200px]"
                  value={idTipoServicio === "" ? "" : String(idTipoServicio)}
                  onChange={(e) => setIdTipoServicio(e.target.value ? Number(e.target.value) : "")}
                >
                  <option value="">Todos</option>
                  {tipos.map((t) => (
                    <option key={t.id_tipo_servicio} value={t.id_tipo_servicio}>
                      {t.descripcion}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Estatus</label>
                <select
                  className="border-2 border-aebnl-border rounded-xl px-3 py-2 text-[13px] min-w-[160px]"
                  value={estatus}
                  onChange={(e) => setEstatus((e.target.value || "") as CitaEstatus | "")}
                >
                  <option value="">Todos</option>
                  <option value="PROGRAMADA">Programada</option>
                  <option value="COMPLETADA">Completada</option>
                  <option value="CANCELADA">Cancelada</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center mb-5 flex-wrap gap-3">
            <div className="bg-white p-1 rounded-[30px] border-2 border-aebnl-border flex gap-1 flex-wrap">
              {viewModes.map((vm) => (
                <button
                  key={vm}
                  type="button"
                  className={`px-4 py-2 rounded-[20px] border-none text-[13px] font-bold cursor-pointer
                    ${calendarView === vm ? "bg-aebnl-primary text-white" : "bg-transparent text-aebnl-text-muted"}`}
                  onClick={() => setCalendarView(vm)}
                >
                  {vm}
                </button>
              ))}
            </div>
            <button type="button" className="btn-primary !py-2.5 !px-[18px] !text-[13px]" onClick={() => setModalNueva(true)}>
              <Plus size={14} className="inline mr-1" /> Nueva cita
            </button>
          </div>

          {calendarView !== "Lista" && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-lg border-2 border-aebnl-border bg-white p-2 text-aebnl-primary hover:bg-aebnl-primary/5 cursor-pointer"
                title="Anterior"
                aria-label="Periodo anterior"
                onClick={() => shiftAnchor(-1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="btn-outline !py-2 !px-3 !text-[12px]"
                onClick={() => setAnchorDate(new Date())}
              >
                Hoy
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-lg border-2 border-aebnl-border bg-white p-2 text-aebnl-primary hover:bg-aebnl-primary/5 cursor-pointer"
                title="Siguiente"
                aria-label="Siguiente periodo"
                onClick={() => shiftAnchor(1)}
              >
                <ChevronRight size={16} />
              </button>
              <span className="ml-2 text-[13px] font-bold text-aebnl-primary capitalize">
                {anchorLabel}
              </span>
            </div>
          )}

          <div className="card mb-6">
            <div className="card-header">
              <span className="card-title flex items-center gap-2">
                <Calendar size={18} /> {calendarView === "Lista" ? "Listado" : calendarView}
              </span>
              <span className="text-[13px] text-aebnl-text-muted">
                {loading ? "Cargando…" : `${citas.length} citas`}
              </span>
            </div>
            {error && <div className="px-6 pt-4 text-sm text-aebnl-danger">{error}</div>}
            {loading ? (
              <div className="p-8 flex justify-center text-aebnl-text-muted">
                <Loader2 className="animate-spin" size={28} />
              </div>
            ) : calendarView === "Lista" ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="table-header">Fecha</th>
                      <th className="table-header">Hora</th>
                      <th className="table-header">Beneficiario</th>
                      <th className="table-header">CURP</th>
                      <th className="table-header">Especialista</th>
                      <th className="table-header">Tipo</th>
                      <th className="table-header">Estatus</th>
                      <th className="table-header !text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {citas.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="table-cell text-center text-aebnl-text-muted">
                          No hay citas en el rango seleccionado.
                        </td>
                      </tr>
                    ) : (
                      citas.map((c) => (
                          <tr key={c.id_cita}>
                            <td className="table-cell whitespace-nowrap font-mono text-[13px]">{c.fecha_cita}</td>
                            <td className="table-cell whitespace-nowrap text-[13px]">{fmtHora(c.hora_inicio)}</td>
                            <td className="table-cell text-[13px]">{c.beneficiario_nombre ?? "—"}</td>
                            <td className="table-cell font-mono text-[12px]">{c.curp ?? "—"}</td>
                            <td className="table-cell text-[13px]">{c.nombre_especialista ?? `#${c.id_especialista}`}</td>
                            <td className="table-cell text-[13px]">
                              <TipoServicioColorLabel
                                idTipoServicio={c.id_tipo_servicio}
                                label={c.descripcion_tipo_servicio ?? `#${c.id_tipo_servicio}`}
                              />
                            </td>
                            <td className="table-cell text-[13px]">{labelEstatus(c.estatus)}</td>
                            <td className="table-cell text-[12px] whitespace-nowrap text-center align-middle">
                              {c.estatus === "PROGRAMADA" && (
                                <div className="inline-flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    className="inline-flex items-center justify-center rounded-lg border-2 border-aebnl-primary/30 bg-white p-2 text-aebnl-primary hover:bg-aebnl-primary/5 cursor-pointer"
                                    title="Reprogramar"
                                    aria-label="Reprogramar cita"
                                    onClick={() => setModalRepo(c)}
                                  >
                                    <Pencil size={16} strokeWidth={2.25} />
                                  </button>
                                  <button
                                    type="button"
                                    className="inline-flex items-center justify-center rounded-lg border-2 border-aebnl-warning/40 bg-white p-2 text-aebnl-warning hover:bg-amber-50 cursor-pointer"
                                    title="Cancelar"
                                    aria-label="Cancelar cita"
                                    onClick={() => setModalCancel(c)}
                                  >
                                    <X size={18} strokeWidth={2.5} />
                                  </button>
                                  <button
                                    type="button"
                                    className="inline-flex items-center justify-center rounded-lg border-2 border-aebnl-success/35 bg-white p-2 text-aebnl-success hover:bg-green-50 cursor-pointer"
                                    title="Marcar como completada"
                                    aria-label="Marcar cita como completada"
                                    onClick={async () => {
                                      try {
                                        await completarCita(c.id_cita);
                                        await loadCitas();
                                      } catch (err) {
                                        alert(getUserFriendlyErrorMessage(err, "No se pudo completar la cita."));
                                      }
                                    }}
                                  >
                                    <Check size={18} strokeWidth={2.5} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-2 md:p-4 overflow-x-auto">
                <CalendarView
                  view={calendarView}
                  anchorDate={anchorDate}
                  citas={citas}
                  onClickCita={(c) => setCitaDetalle(c)}
                />
              </div>
            )}
          </div>

          <CitasTipoServicioLeyenda tipos={tipos} />

        </>
      )}

      {modalNueva && (
        <NuevaCitaModal
          onClose={() => setModalNueva(false)}
          especialistas={especialistas}
          beneficiarios={beneficiarios}
          tipos={tipos}
          initialFolio={preFolio ? Number(preFolio) : undefined}
          initialCurp={preCurp ?? undefined}
          onSaved={async () => {
            setModalNueva(false);
            await loadCitas();
          }}
        />
      )}

      {modalRepo && (
        <ReprogramarModal
          cita={modalRepo}
          onClose={() => setModalRepo(null)}
          onSaved={async () => {
            setModalRepo(null);
            await loadCitas();
          }}
        />
      )}

      {modalCancel && (
        <CancelarModal
          cita={modalCancel}
          onClose={() => setModalCancel(null)}
          onSaved={async () => {
            setModalCancel(null);
            await loadCitas();
          }}
        />
      )}

      {citaDetalle && (
        <CitaDetalleModal
          cita={citaDetalle}
          onClose={() => setCitaDetalle(null)}
          onReprogramar={(c) => {
            setCitaDetalle(null);
            setModalRepo(c);
          }}
          onCancelar={(c) => {
            setCitaDetalle(null);
            setModalCancel(c);
          }}
          onCompletar={async (c) => {
            setCitaDetalle(null);
            try {
              await completarCita(c.id_cita);
              await loadCitas();
            } catch (err) {
              alert(getUserFriendlyErrorMessage(err, "No se pudo completar la cita."));
            }
          }}
        />
      )}
    </div>
  );
}

function NuevaCitaModal({
  onClose,
  especialistas,
  beneficiarios,
  tipos,
  initialFolio,
  initialCurp,
  onSaved,
}: {
  onClose: () => void;
  especialistas: EspecialistaListItem[];
  beneficiarios: BeneficiaryListRow[];
  tipos: TipoServicioCatalogItem[];
  initialFolio?: number;
  initialCurp?: string;
  onSaved: () => Promise<void>;
}) {
  const [selectedFolio, setSelectedFolio] = useState<number | null>(() => {
    if (initialFolio != null) return initialFolio;
    if (initialCurp?.trim()) {
      const c = initialCurp.trim().toUpperCase();
      return beneficiarios.find((b) => b.curp?.toUpperCase() === c)?.folio ?? null;
    }
    return null;
  });
  const [idEsp, setIdEsp] = useState<number | "">(() => especialistas[0]?.id_especialista ?? "");
  const idTipoConsulta = useMemo(() => {
    const consulta = tipos.find((t) => t.descripcion.trim().toUpperCase() === "CONSULTA");
    return consulta?.id_tipo_servicio ?? tipos[0]?.id_tipo_servicio ?? null;
  }, [tipos]);
  const horarioDefaults = useCitaHorarioDefaults();
  const [fechaCita, setFechaCita] = useState(horarioDefaults.fecha);
  const [slotInicio, setSlotInicio] = useState<number | null>(horarioDefaults.selectedMinutes);
  const [dur, setDur] = useState(horarioDefaults.duracion);
  const [notas, setNotas] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sugerencias, setSugerencias] = useState<{ inicio: string; fin: string }[]>([]);

  useEffect(() => {
    if (especialistas.length && idEsp === "") setIdEsp(especialistas[0].id_especialista);
  }, [especialistas, idEsp]);

  async function submit() {
    setErr(null);
    setSugerencias([]);
    if (selectedFolio == null) {
      setErr("Seleccione al beneficiario.");
      return;
    }
    const folioPayload: number = selectedFolio;
    const curpPayload: string | null = null;
    if (idEsp === "" || idTipoConsulta == null) {
      setErr(idTipoConsulta == null ? "No se encontró el tipo de servicio Consulta en el catálogo." : "Seleccione especialista.");
      return;
    }
    if (slotInicio == null) {
      setErr("Seleccione un horario disponible.");
      return;
    }
    const hora_inicio = slotStartToIso(fechaCita, slotInicio);
    setSaving(true);
    try {
      await createCita({
        folio: folioPayload,
        curp: curpPayload,
        id_especialista: Number(idEsp),
        id_tipo_servicio: idTipoConsulta,
        hora_inicio,
        duracion_minutos: dur,
        notas: notas.trim() || null,
      });
      await onSaved();
    } catch (e) {
      if (e instanceof AppointmentConflictError) {
        setErr(e.message);
        setSugerencias(e.sugerencias);
      } else {
        setErr(getUserFriendlyErrorMessage(e, "No se pudo crear la cita."));
      }
    } finally {
      setSaving(false);
    }
  }

  function aplicarSugerencia(inicioIso: string) {
    const d = new Date(inicioIso);
    if (!Number.isNaN(d.getTime())) {
      setFechaCita(isoDate(d));
      setSlotInicio(d.getHours() * 60 + d.getMinutes());
    }
    setSugerencias([]);
  }

  return (
    <div className="modal-overlay p-4 py-8 sm:py-10 overflow-y-auto" onClick={onClose}>
      <div
        className="bg-white rounded-3xl w-full max-w-4xl max-h-[min(56rem,calc(100vh-4rem))] flex flex-col overflow-hidden shadow-xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-6 shrink-0">
          <h2 className="text-lg font-extrabold text-aebnl-primary">Nueva cita</h2>
          {err && <div className="mt-3 text-sm text-aebnl-danger">{err}</div>}
        </div>
        <div className="flex flex-col md:flex-row flex-1 min-h-0 gap-0 px-6 pt-4 pb-2">
          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto">
            <div className="grid gap-3 pb-2 md:pr-3">
              <div className="w-full min-w-0">
                <span className="text-[11px] font-bold text-aebnl-text-muted uppercase">Beneficiario</span>
                <SearchableSelect<BeneficiaryListRow>
                  className="mt-1"
                  items={beneficiarios}
                  value={selectedFolio}
                  onChange={(v) => setSelectedFolio(v == null ? null : Number(v))}
                  getKey={(b) => b.folio}
                  getLabel={(b) => `${beneficiarioFullName(b)} — Folio ${b.folio}`}
                  getSublabel={(b) => `CURP ${b.curp}`}
                  getSearchText={(b) => `${beneficiarioFullName(b)} ${b.curp} ${b.folio}`}
                  placeholder="Busca por nombre, CURP o folio…"
                  emptyText="Sin beneficiarios que coincidan."
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-aebnl-text-muted uppercase">Especialista</label>
                <SearchableSelect<EspecialistaListItem>
                  className="mt-1"
                  items={especialistas}
                  value={idEsp === "" ? null : idEsp}
                  onChange={(v) => {
                    setIdEsp(v == null ? "" : Number(v));
                    setSlotInicio(null);
                  }}
                  getKey={(s) => s.id_especialista}
                  getLabel={(s) => s.nombre}
                  getSublabel={(s) => s.especialidad ?? null}
                  getSearchText={(s) => `${s.nombre} ${s.especialidad ?? ""}`}
                  placeholder="Busca un especialista…"
                  emptyText="Sin especialistas."
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-aebnl-text-muted uppercase">Tipo de servicio</label>
                <input
                  type="text"
                  className="w-full border-2 border-aebnl-border rounded-xl px-3 py-2 mt-1 bg-[rgba(0,60,100,0.04)] text-aebnl-text-muted cursor-not-allowed"
                  value="Consulta"
                  readOnly
                  aria-readonly="true"
                />
              </div>
              <CitaHorarioPicker
                idEspecialista={idEsp}
                fecha={fechaCita}
                onFechaChange={(f) => {
                  setFechaCita(f);
                  setSlotInicio(null);
                }}
                duracion={dur}
                onDuracionChange={setDur}
                selectedMinutes={slotInicio}
                onSelectMinutes={setSlotInicio}
              />
              <div>
                <label className="text-[11px] font-bold text-aebnl-text-muted uppercase">Notas</label>
                <textarea
                  className="w-full border-2 border-aebnl-border rounded-xl px-3 py-2 mt-1 text-[13px]"
                  rows={2}
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                />
              </div>
            </div>
          </div>
          {sugerencias.length > 0 && (
            <aside className="w-full md:w-80 shrink-0 flex flex-col min-h-0 border-t md:border-t-0 md:border-l border-amber-200 md:pl-4 pt-4 md:pt-0 md:max-h-full">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-col min-h-0 flex-1 max-h-48 md:max-h-full overflow-hidden">
                <div className="text-[12px] font-bold text-amber-900 mb-2 shrink-0">Horarios sugeridos</div>
                <div className="flex flex-col gap-1 overflow-y-auto min-h-0">
                  {sugerencias.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      className="text-left text-[12px] font-mono text-aebnl-primary underline"
                      onClick={() => aplicarSugerencia(s.inicio)}
                    >
                      {fmtHora(s.inicio)} → {fmtHora(s.fin)}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
        <div className="px-6 py-4 border-t border-aebnl-border shrink-0 flex justify-end gap-2 bg-white">
          <button type="button" className="btn-outline" onClick={onClose}>
            Cerrar
          </button>
          <button type="button" className="btn-primary" disabled={saving} onClick={submit}>
            {saving ? <Loader2 className="animate-spin inline" size={16} /> : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ReprogramarModal({
  cita,
  onClose,
  onSaved,
}: {
  cita: CitaOut;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [motivo, setMotivo] = useState("");
  const inicioActual = new Date(cita.hora_inicio);
  const [fechaCita, setFechaCita] = useState(() =>
    Number.isNaN(inicioActual.getTime()) ? isoDate(new Date()) : isoDateLocal(inicioActual),
  );
  const [slotInicio, setSlotInicio] = useState<number | null>(() =>
    Number.isNaN(inicioActual.getTime()) ? null : inicioActual.getHours() * 60 + inicioActual.getMinutes(),
  );
  const [dur, setDur] = useState(cita.duracion_minutos ?? DURACION_CITA_DEFAULT);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sugerencias, setSugerencias] = useState<{ inicio: string; fin: string }[]>([]);

  async function submit() {
    if (motivo.trim().length < 3) {
      setErr("El motivo debe tener al menos 3 caracteres.");
      return;
    }
    if (slotInicio == null) {
      setErr("Seleccione un horario disponible.");
      return;
    }
    setErr(null);
    setSugerencias([]);
    setSaving(true);
    try {
      await reprogramarCita(cita.id_cita, {
        motivo: motivo.trim(),
        hora_inicio: slotStartToIso(fechaCita, slotInicio),
        duracion_minutos: dur,
      });
      await onSaved();
    } catch (e) {
      if (e instanceof AppointmentConflictError) {
        setErr(e.message);
        setSugerencias(e.sugerencias);
      } else {
        setErr(getUserFriendlyErrorMessage(e, "No se pudo completar la operación."));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay p-4 py-8 sm:py-10 overflow-y-auto" onClick={onClose}>
      <div
        className="bg-white rounded-3xl w-full max-w-3xl max-h-[min(40rem,calc(100vh-4rem))] flex flex-col overflow-hidden shadow-xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-6 shrink-0">
          <h2 className="text-lg font-extrabold text-aebnl-primary">Reprogramar cita</h2>
          <p className="text-[12px] text-aebnl-text-muted mt-2">
            Beneficiario: {cita.beneficiario_nombre ?? cita.curp ?? cita.folio}
          </p>
          {err && <div className="mt-3 text-sm text-aebnl-danger">{err}</div>}
        </div>
        <div className="flex flex-col md:flex-row flex-1 min-h-0 gap-0 px-6 pt-4 pb-2">
          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto">
            <div className="space-y-3 pb-2 md:pr-3">
              <div>
                <label className="text-[11px] font-bold text-aebnl-text-muted uppercase">Motivo</label>
                <textarea
                  className="w-full border-2 border-aebnl-border rounded-xl px-3 py-2 mt-1 text-[13px]"
                  rows={2}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                />
              </div>
              <CitaHorarioPicker
                idEspecialista={cita.id_especialista}
                fecha={fechaCita}
                onFechaChange={(f) => {
                  setFechaCita(f);
                  setSlotInicio(null);
                }}
                duracion={dur}
                onDuracionChange={setDur}
                selectedMinutes={slotInicio}
                onSelectMinutes={setSlotInicio}
                excludeCitaId={cita.id_cita}
              />
            </div>
          </div>
          {sugerencias.length > 0 && (
            <aside className="w-full md:w-80 shrink-0 flex flex-col min-h-0 border-t md:border-t-0 md:border-l border-amber-200 md:pl-4 pt-4 md:pt-0 md:max-h-full">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-col min-h-0 flex-1 max-h-48 md:max-h-full overflow-hidden text-[12px]">
                <div className="font-bold text-amber-900 mb-2 shrink-0">Horarios sugeridos</div>
                <div className="flex flex-col gap-1 overflow-y-auto min-h-0">
                  {sugerencias.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      className="block w-full text-left font-mono underline text-aebnl-primary py-0.5"
                      onClick={() => {
                        const d = new Date(s.inicio);
                        if (!Number.isNaN(d.getTime())) {
                          setFechaCita(isoDate(d));
                          setSlotInicio(d.getHours() * 60 + d.getMinutes());
                        }
                        setSugerencias([]);
                      }}
                    >
                      {fmtHora(s.inicio)} → {fmtHora(s.fin)}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
        <div className="px-6 py-4 border-t border-aebnl-border shrink-0 flex justify-end gap-2 bg-white">
          <button type="button" className="btn-outline" onClick={onClose}>
            Cerrar
          </button>
          <button type="button" className="btn-primary" disabled={saving} onClick={submit}>
            {saving ? <Loader2 className="animate-spin inline" size={16} /> : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}

function CancelarModal({
  cita,
  onClose,
  onSaved,
}: {
  cita: CitaOut;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [motivo, setMotivo] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (motivo.trim().length < 3) {
      setErr("El motivo debe tener al menos 3 caracteres.");
      return;
    }
    setErr(null);
    setSaving(true);
    try {
      await cancelarCita(cita.id_cita, { motivo: motivo.trim() });
      await onSaved();
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudo completar la operación."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay p-4 py-8 sm:py-10 overflow-y-auto" onClick={onClose}>
      <div
        className="bg-white rounded-3xl max-w-md w-full max-h-[min(32rem,calc(100vh-4rem))] flex flex-col overflow-hidden shadow-xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-6 shrink-0">
          <h2 className="text-lg font-extrabold text-aebnl-primary">Cancelar cita</h2>
          <p className="text-[12px] text-aebnl-text-muted mt-2">{cita.beneficiario_nombre ?? cita.curp}</p>
          {err && <div className="mt-3 text-sm text-aebnl-danger">{err}</div>}
        </div>
        <div className="px-6 pt-4 pb-2 flex-1 min-h-0 overflow-y-auto">
          <label className="text-[11px] font-bold text-aebnl-text-muted uppercase">Motivo</label>
          <textarea
            className="w-full border-2 border-aebnl-border rounded-xl px-3 py-2 mt-1 text-[13px]"
            rows={3}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>
        <div className="px-6 py-4 border-t border-aebnl-border shrink-0 flex justify-end gap-2 bg-white">
          <button type="button" className="btn-outline" onClick={onClose}>
            Cerrar
          </button>
          <button
            type="button"
            className="btn-outline border-aebnl-danger text-aebnl-danger"
            disabled={saving}
            onClick={submit}
          >
            {saving ? <Loader2 className="animate-spin inline" size={16} /> : "Confirmar cancelación"}
          </button>
        </div>
      </div>
    </div>
  );
}
