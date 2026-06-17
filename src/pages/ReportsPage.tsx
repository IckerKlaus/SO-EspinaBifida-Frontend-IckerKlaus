import { useCallback, useEffect, useMemo, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { FileText, Download, Loader2, RefreshCw, Users } from "lucide-react";
import {
  downloadPeriodServicesReport,
  getPeriodServicesReport,
} from "@api/periodServiceReport";
import aebnlLogo from "@assets/aebnllogo.jpg";
import type { PeriodServiceReportResponse } from "@schemas/periodServiceReport";
import { fmtFechaPapel } from "@schemas/periodServiceReport";
import {
  downloadReporteDemografico,
  fetchEntidadesFederativas,
  fetchMunicipiosCiudad,
  getReporteDemografico,
  type ReporteDemograficoQuery,
} from "@api/reporteDemografico";
import type {
  EntidadFederativaItem,
  ReporteDemograficoResponse,
} from "@schemas/reporteDemografico";

export default function ReportsPage() {
  const [periodoFechaDesde, setPeriodoFechaDesde] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
  });
  const [periodoFechaHasta, setPeriodoFechaHasta] = useState(() => new Date().toISOString().slice(0, 10));
  const [periodoLoading, setPeriodoLoading] = useState(false);
  const [periodoError, setPeriodoError] = useState<string | null>(null);
  const [periodoReport, setPeriodoReport] = useState<PeriodServiceReportResponse | null>(null);
  const [periodoExporting, setPeriodoExporting] = useState<"pdf" | "excel" | null>(null);

  const currentYear = new Date().getFullYear();
  const demoYearOptions = useMemo(
    () => Array.from({ length: 16 }, (_, i) => currentYear - i),
    [currentYear],
  );

  // HU-12: reporte demográfico
  const [demoEstadoId, setDemoEstadoId] = useState<number | "">("");
  const [demoMunicipio, setDemoMunicipio] = useState<string>("");
  const [demoAnio, setDemoAnio] = useState<number>(() => new Date().getFullYear());
  const [demoEstados, setDemoEstados] = useState<EntidadFederativaItem[]>([]);
  const [demoMunicipios, setDemoMunicipios] = useState<string[]>([]);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoReport, setDemoReport] = useState<ReporteDemograficoResponse | null>(null);
  const [demoExporting, setDemoExporting] = useState<"pdf" | "excel" | null>(null);

  const demoQuery: ReporteDemograficoQuery = useMemo(
    () => ({
      anio: demoAnio,
      id_estado_residencia: demoEstadoId === "" ? undefined : Number(demoEstadoId),
      municipio: demoMunicipio || undefined,
    }),
    [demoAnio, demoEstadoId, demoMunicipio],
  );

  useEffect(() => {
    let cancel = false;
    fetchEntidadesFederativas()
      .then((rows) => {
        if (!cancel) setDemoEstados(rows);
      })
      .catch(() => {
        if (!cancel) setDemoEstados([]);
      });
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    let cancel = false;
    fetchMunicipiosCiudad(demoEstadoId === "" ? undefined : Number(demoEstadoId))
      .then((rows) => {
        if (!cancel) setDemoMunicipios(rows);
      })
      .catch(() => {
        if (!cancel) setDemoMunicipios([]);
      });
    return () => {
      cancel = true;
    };
  }, [demoEstadoId]);

  const loadDemoReport = useCallback(
    async (signal?: AbortSignal) => {
      setDemoLoading(true);
      setDemoError(null);
      try {
        const data = await getReporteDemografico(demoQuery, signal);
        if (signal?.aborted) return;
        setDemoReport(data);
      } catch (e) {
        if (signal?.aborted) return;
        setDemoReport(null);
        setDemoError(getUserFriendlyErrorMessage(e, "No se pudo generar el reporte demográfico."));
      } finally {
        if (!signal?.aborted) setDemoLoading(false);
      }
    },
    [demoQuery],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void loadDemoReport(ctrl.signal);
    return () => ctrl.abort();
  }, [loadDemoReport]);

  const triggerExportDemo = async (format: "pdf" | "excel") => {
    setDemoExporting(format);
    setDemoError(null);
    try {
      const { blob, filename } = await downloadReporteDemografico(format, demoQuery);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setDemoError(getUserFriendlyErrorMessage(e, "No se pudo exportar el reporte demográfico."));
    } finally {
      setDemoExporting(null);
    }
  };

  const loadPeriodoReport = useCallback(async () => {
    if (!periodoFechaDesde || !periodoFechaHasta) {
      setPeriodoError("Selecciona fecha inicio y fecha fin.");
      return;
    }
    setPeriodoLoading(true);
    setPeriodoError(null);
    try {
      const data = await getPeriodServicesReport(periodoFechaDesde, periodoFechaHasta);
      setPeriodoReport(data);
    } catch (e) {
      setPeriodoReport(null);
      setPeriodoError(getUserFriendlyErrorMessage(e, "No se pudo generar el reporte por periodo."));
    } finally {
      setPeriodoLoading(false);
    }
  }, [periodoFechaDesde, periodoFechaHasta]);

  useEffect(() => {
    void loadPeriodoReport();
  }, [loadPeriodoReport]);

  const triggerExportPeriodo = async (format: "pdf" | "excel") => {
    if (!periodoFechaDesde || !periodoFechaHasta) {
      setPeriodoError("Selecciona fecha inicio y fecha fin.");
      return;
    }
    setPeriodoExporting(format);
    setPeriodoError(null);
    try {
      const blob = await downloadPeriodServicesReport(format, periodoFechaDesde, periodoFechaHasta);
      const ext = format === "pdf" ? "pdf" : "xlsx";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `reporte_servicios_${periodoFechaDesde}_${periodoFechaHasta}.${ext}`;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setPeriodoError(getUserFriendlyErrorMessage(e, "No se pudo exportar el reporte por periodo."));
    } finally {
      setPeriodoExporting(null);
    }
  };

  return (
    <div className="w-full">
      <div className="space-y-6">
        <div className="p-4 px-6 bg-white rounded-[20px] border-2 border-aebnl-border">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-aebnl-primary">Resumen de periodo</h2>
              <p className="text-[13px] text-aebnl-text-muted mt-0.5">
                Formato institucional: servicios, ciudades y estudios del periodo seleccionado.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void triggerExportPeriodo("pdf")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={periodoLoading || periodoExporting !== null}
              >
                {periodoExporting === "pdf" ? <Loader2 className="animate-spin" size={16} /> : <FileText size={16} />}
                Exportar PDF
              </button>
              <button
                type="button"
                onClick={() => void triggerExportPeriodo("excel")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={periodoLoading || periodoExporting !== null}
              >
                {periodoExporting === "excel" ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Download size={16} />
                )}
                Exportar Excel
              </button>
              <button
                type="button"
                onClick={() => void loadPeriodoReport()}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-white font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={periodoLoading}
              >
                {periodoLoading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                Actualizar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4 mb-4">
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Fecha inicio</label>
              <input
                type="date"
                className="input text-sm py-2"
                value={periodoFechaDesde}
                onChange={(e) => setPeriodoFechaDesde(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Fecha fin</label>
              <input
                type="date"
                className="input text-sm py-2"
                value={periodoFechaHasta}
                onChange={(e) => setPeriodoFechaHasta(e.target.value)}
              />
            </div>
          </div>

          {periodoError && (
            <div className="mb-4 text-sm text-aebnl-danger bg-aebnl-bg rounded-xl px-4 py-3">{periodoError}</div>
          )}

          {periodoLoading && (
            <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-8 justify-center">
              <Loader2 className="animate-spin" size={20} /> Generando reporte…
            </div>
          )}

          {!periodoLoading && periodoReport && (
            <div className="border border-aebnl-border rounded-xl p-4 bg-white text-[13px]">
              <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <img src={aebnlLogo} alt="AEBNL" className="h-10 w-auto object-contain" />
                  <span className="text-[10px] font-bold leading-tight text-aebnl-primary max-w-[140px]">
                    ASOCIACIÓN DE ESPINA BÍFIDA DE NUEVO LEÓN, A.B.P.
                  </span>
                </div>
                <div className="text-center">
                  <h3 className="text-base font-extrabold text-aebnl-primary">Resumen de Periodo</h3>
                  <p className="text-[12px] mt-0.5">
                    del <strong>{fmtFechaPapel(periodoReport.fecha_desde)}</strong> al{" "}
                    <strong>{fmtFechaPapel(periodoReport.fecha_hasta)}</strong>
                  </p>
                </div>
                <div className="text-right text-[12px] font-semibold">
                  {fmtFechaPapel(periodoReport.fecha_generacion.slice(0, 10))}
                </div>
              </div>

              <div className="mb-3 text-[11px] text-aebnl-text-muted">
                Generado por: <strong>{periodoReport.usuario_generador}</strong>
              </div>

              <div className="mb-4">
                <div className="font-bold text-[12px] mb-2">Resumen de Servicios</div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-2 text-[12px]">
                  {(
                    [
                      ["Cant. Credenciales", periodoReport.resumen_global.cant_credenciales],
                      ["Cant. Servicios", periodoReport.resumen_global.cant_servicios],
                      ["Exentos", periodoReport.resumen_global.exentos],
                      ["Cuota", periodoReport.resumen_global.cuota],
                      ["Hombres", periodoReport.resumen_global.hombres],
                      ["Mujeres", periodoReport.resumen_global.mujeres],
                      ["Urbano", periodoReport.resumen_global.urbano],
                      ["Rural", periodoReport.resumen_global.rural],
                      ["Lactantes", periodoReport.resumen_global.lactantes],
                      ["Niños", periodoReport.resumen_global.ninos],
                      ["Adolescentes", periodoReport.resumen_global.adolescentes],
                      ["Adultos", periodoReport.resumen_global.adultos],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label} className="flex items-baseline gap-2 border-b border-aebnl-border pb-1">
                      <span className="font-bold whitespace-nowrap">{label}</span>
                      <span className="font-extrabold text-aebnl-primary">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="font-bold text-[12px] mb-2">Detalle</div>
              <div className="grid grid-cols-1 xl:grid-cols-[1fr_280px] gap-4">
                <div className="flex gap-1 min-w-0">
                  <div
                    className="flex items-center justify-center text-[10px] font-bold uppercase tracking-wide
                                   border border-aebnl-border px-1 shrink-0"
                    style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                  >
                    Servicios
                  </div>
                  <div className="overflow-x-auto flex-1 border border-aebnl-border">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-aebnl-bg font-bold uppercase text-[10px]">
                        <tr>
                          <th className="px-2 py-1 w-14">Cant.</th>
                          <th className="px-2 py-1">Servicios</th>
                          <th className="px-2 py-1 w-16">Unidad</th>
                        </tr>
                      </thead>
                      <tbody>
                        {periodoReport.servicios.map((row) => (
                          <tr key={`${row.descripcion}-${row.unidad}`} className="border-t border-aebnl-border">
                            <td className="px-2 py-0.5">{row.cantidad}</td>
                            <td className="px-2 py-0.5">{row.descripcion}</td>
                            <td className="px-2 py-0.5">{row.unidad}</td>
                          </tr>
                        ))}
                        {periodoReport.servicios.length === 0 && (
                          <tr className="border-t border-aebnl-border">
                            <td colSpan={3} className="px-2 py-2 text-aebnl-text-muted">
                              Sin datos en el periodo
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex gap-1">
                    <div
                      className="flex items-center justify-center text-[10px] font-bold uppercase
                                     border border-aebnl-border px-1 shrink-0"
                      style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                    >
                      Ciudades
                    </div>
                    <div className="overflow-x-auto flex-1 border border-aebnl-border">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-aebnl-bg font-bold uppercase text-[10px]">
                          <tr>
                            <th className="px-2 py-1 w-12">Cant.</th>
                            <th className="px-2 py-1">Ciudad</th>
                          </tr>
                        </thead>
                        <tbody>
                          {periodoReport.ciudades.map((row) => (
                            <tr key={row.ciudad} className="border-t border-aebnl-border">
                              <td className="px-2 py-0.5">{row.cantidad}</td>
                              <td className="px-2 py-0.5">{row.ciudad}</td>
                            </tr>
                          ))}
                          {periodoReport.ciudades.length === 0 && (
                            <tr className="border-t border-aebnl-border">
                              <td colSpan={2} className="px-2 py-2 text-aebnl-text-muted">
                                Sin datos
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    <div
                      className="flex items-center justify-center text-[10px] font-bold uppercase
                                     border border-aebnl-border px-1 shrink-0"
                      style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                    >
                      Estudios
                    </div>
                    <div className="overflow-x-auto flex-1 border border-aebnl-border">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-aebnl-bg font-bold uppercase text-[10px]">
                          <tr>
                            <th className="px-2 py-1 w-12">Cant.</th>
                            <th className="px-2 py-1">Estudios</th>
                          </tr>
                        </thead>
                        <tbody>
                          {periodoReport.estudios.map((row) => (
                            <tr key={row.estudio} className="border-t border-aebnl-border">
                              <td className="px-2 py-0.5">{row.cantidad}</td>
                              <td className="px-2 py-0.5">{row.estudio}</td>
                            </tr>
                          ))}
                          {periodoReport.estudios.length === 0 && (
                            <tr className="border-t border-aebnl-border">
                              <td colSpan={2} className="px-2 py-2 text-aebnl-text-muted">
                                Sin datos
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-[10px] text-aebnl-text-muted">
                El detalle por CURP está disponible en la hoja «Detalle CURP» al exportar Excel.
              </p>
            </div>
          )}
        </div>

        {/* HU-12: Reporte demográfico de personas atendidas */}
        <div className="p-4 px-6 bg-white rounded-[20px] border-2 border-aebnl-border">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-aebnl-primary flex items-center gap-2">
                <Users size={18} /> Reporte demográfico de personas atendidas
              </h2>
              <p className="text-[13px] text-aebnl-text-muted mt-0.5">
                Beneficiarios atendidos clasificados por etapa de vida. Filtros por año, estado y
                municipio de residencia.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void triggerExportDemo("pdf")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={demoLoading || demoExporting !== null}
              >
                {demoExporting === "pdf" ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <FileText size={16} />
                )}
                Exportar PDF
              </button>
              <button
                type="button"
                onClick={() => void triggerExportDemo("excel")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={demoLoading || demoExporting !== null}
              >
                {demoExporting === "excel" ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Download size={16} />
                )}
                Exportar Excel
              </button>
              <button
                type="button"
                onClick={() => void loadDemoReport()}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-white font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={demoLoading}
              >
                {demoLoading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                Actualizar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4 mb-4">
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Estado de residencia
              </label>
              <select
                className="input text-sm py-2"
                value={demoEstadoId}
                onChange={(e) => {
                  const v = e.target.value;
                  setDemoEstadoId(v === "" ? "" : Number(v));
                  setDemoMunicipio("");
                }}
              >
                <option value="">Todos</option>
                {demoEstados.map((s) => (
                  <option key={s.id_entidad} value={s.id_entidad}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Municipio
              </label>
              <select
                className="input text-sm py-2"
                value={demoMunicipio}
                onChange={(e) => setDemoMunicipio(e.target.value)}
              >
                <option value="">Todos</option>
                {demoMunicipios.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Año
              </label>
              <select
                className="input text-sm py-2 min-w-[120px]"
                value={demoAnio}
                onChange={(e) => setDemoAnio(Number(e.target.value))}
              >
                {demoYearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {demoError && (
            <div className="mb-4 text-sm text-aebnl-danger bg-aebnl-bg rounded-xl px-4 py-3">
              {demoError}
            </div>
          )}

          {demoLoading && (
            <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-8 justify-center">
              <Loader2 className="animate-spin" size={20} /> Generando reporte demográfico…
            </div>
          )}

          {!demoLoading && demoReport && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-5">
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Total personas atendidas</div>
                  <div className="text-xl font-extrabold text-aebnl-primary">
                    {demoReport.total_atendidos}
                  </div>
                </div>
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Año</div>
                  <div className="text-base font-extrabold text-aebnl-primary">{demoReport.filtros.anio}</div>
                </div>
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Estado</div>
                  <div className="text-base font-extrabold text-aebnl-primary">
                    {demoReport.filtros.nombre_estado ?? "Todos"}
                  </div>
                </div>
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Municipio</div>
                  <div className="text-base font-extrabold text-aebnl-primary">
                    {demoReport.filtros.municipio ?? "Todos"}
                  </div>
                </div>
              </div>

              <div className="mb-2 text-xs text-aebnl-text-muted">
                Generado por: <strong>{demoReport.usuario_generador}</strong> | Fecha de
                generación:{" "}
                <strong>{demoReport.fecha_generacion.replace("T", " ").slice(0, 19)}</strong> |
                Fecha de referencia: <strong>{demoReport.fecha_referencia}</strong>
              </div>

              <div className="overflow-x-auto rounded-xl border border-aebnl-border mb-4">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-aebnl-bg text-aebnl-text-muted font-bold uppercase text-[11px]">
                    <tr>
                      <th className="px-3 py-2">Grupo poblacional</th>
                      <th className="px-3 py-2">Rango de edad</th>
                      <th className="px-3 py-2 text-right">Personas</th>
                      <th className="px-3 py-2 text-right">% del total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demoReport.grupos.map((g) => {
                      const rango =
                        g.edad_max >= 200 ? `${g.edad_min}+ años` : `${g.edad_min}–${g.edad_max} años`;
                      return (
                        <tr key={g.clave} className="border-t border-aebnl-border">
                          <td className="px-3 py-2">{g.etiqueta}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{rango}</td>
                          <td className="px-3 py-2 text-right font-semibold">{g.total}</td>
                          <td className="px-3 py-2 text-right">{g.porcentaje}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="text-[11px] text-aebnl-text-muted bg-aebnl-bg rounded-xl px-4 py-3 leading-relaxed">
                <strong>Aviso de confidencialidad:</strong> {demoReport.leyenda_confidencialidad}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
