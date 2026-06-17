import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  MapPin,
  TrendingUp,
  ArrowRight,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { fetchEstadisticasResumen, fetchMunicipiosCiudad } from "@api/statistics";
import { ESTADOS_MEXICO } from "@constants/estadosMexico";
import BarChart from "@components/BarChart";
import DistribucionBarras from "@components/DistribucionBarras";
import StatsCard from "@components/StatsCard";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { defaultEstadisticasPeriod, type EstadisticasResumen } from "@schemas/statistics";

export default function DashboardPage() {
  const [idEstado, setIdEstado] = useState<string>("");
  const [ciudad, setCiudad] = useState("");
  const [fechaDesde, setFechaDesde] = useState(() => defaultEstadisticasPeriod().fechaDesde);
  const [fechaHasta, setFechaHasta] = useState(() => defaultEstadisticasPeriod().fechaHasta);
  const [municipios, setMunicipios] = useState<string[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [stats, setStats] = useState<EstadisticasResumen | null>(null);

  const idEstadoNum = idEstado === "" ? undefined : Number(idEstado);
  const periodoInvalido = Boolean(fechaDesde && fechaHasta && fechaDesde > fechaHasta);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const list = await fetchMunicipiosCiudad(idEstadoNum);
        if (!cancelled) {
          setMunicipios(list);
          setCiudad((c) => (c && list.includes(c) ? c : ""));
        }
      } catch {
        if (!cancelled) {
          setMunicipios([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idEstadoNum]);

  const loadStats = useCallback(async () => {
    if (periodoInvalido) {
      setStatsError("La fecha inicial no puede ser posterior a la fecha final.");
      setStats(null);
      return;
    }
    setStatsLoading(true);
    setStatsError(null);
    try {
      const data = await fetchEstadisticasResumen({
        fecha_desde: fechaDesde.trim() || undefined,
        fecha_hasta: fechaHasta.trim() || undefined,
        id_estado_residencia: idEstadoNum,
        ciudad: ciudad.trim() || undefined,
      });
      setStats(data);
    } catch (e) {
      setStats(null);
      setStatsError(getUserFriendlyErrorMessage(e, "No se pudieron cargar las estadísticas."));
    } finally {
      setStatsLoading(false);
    }
  }, [fechaDesde, fechaHasta, idEstadoNum, ciudad, periodoInvalido]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const chartMeses =
    stats?.personas_atendidas_por_mes.map((p) => ({
      label: p.etiqueta,
      value: p.personas_atendidas,
    })) ?? [];

  const mesesEnPeriodo = stats?.personas_atendidas_por_mes.length ?? 0;

  return (
    <>
      <div className="space-y-6 mb-7">
        <div className="p-4 px-6 bg-white rounded-[20px] border-2 border-aebnl-border">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-aebnl-primary">Estadísticas</h2>
              <p className="text-[13px] text-aebnl-text-muted mt-0.5 max-w-2xl">
                Indicadores de beneficiarios confirmados que recibieron al menos un servicio en el
                periodo seleccionado. Puedes filtrar por estado y municipio según el domicilio
                registrado.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void loadStats()}
                disabled={statsLoading || periodoInvalido}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-white font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
              >
                {statsLoading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                Actualizar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4 mb-2">
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Estado de residencia
              </label>
              <select
                className="input text-sm py-2 min-w-[200px]"
                value={idEstado}
                onChange={(e) => {
                  setIdEstado(e.target.value);
                  setCiudad("");
                }}
              >
                <option value="">Todos</option>
                {ESTADOS_MEXICO.map((e) => (
                  <option key={e.id} value={String(e.id)}>
                    {e.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Municipio / localidad (ciudad)
              </label>
              <select
                className="input text-sm py-2 min-w-[220px]"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
              >
                <option value="">Todos en el estado</option>
                {municipios.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Fecha inicial
              </label>
              <input
                type="date"
                className="input text-sm py-2"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Fecha final
              </label>
              <input
                type="date"
                className="input text-sm py-2"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
              />
            </div>
          </div>
          <p className="text-[12px] text-aebnl-text-muted">{stats?.nota_municipio}</p>

          {statsError && (
            <div className="mt-4 text-sm text-aebnl-danger bg-aebnl-bg rounded-xl px-4 py-3">{statsError}</div>
          )}
          {statsLoading && !stats && (
            <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-10 justify-center">
              <Loader2 className="animate-spin" size={20} /> Cargando indicadores…
            </div>
          )}

          {statsLoading && stats && (
            <p className="text-[12px] text-aebnl-accent font-semibold mb-2">Actualizando indicadores…</p>
          )}

          {stats && (
            <>
              <p className="text-[12px] text-aebnl-text-muted mb-4">
                Datos del periodo{" "}
                <span className="font-mono font-semibold">{stats.fecha_desde}</span> al{" "}
                <span className="font-mono font-semibold">{stats.fecha_hasta}</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatsCard
                  label="Personas atendidas"
                  value={stats.total_personas_atendidas}
                  icon={<MapPin size={28} />}
                  trend="Con al menos un servicio"
                  info="Beneficiarios confirmados que recibieron al menos un servicio otorgado en el periodo y zona seleccionados."
                  accentColor="border-l-aebnl-primary"
                  trendColor="text-aebnl-text-muted"
                />
                <StatsCard
                  label="Con membresía al corriente"
                  value={stats.pacientes_activos}
                  icon={<Users size={28} />}
                  trend="Vigente al cierre del periodo"
                  info="Entre quienes fueron atendidos en el periodo, cuántos tenían membresía vigente en la fecha final."
                  accentColor="border-l-aebnl-success"
                  trendColor="text-aebnl-text-muted"
                />
                <StatsCard
                  label="Nuevos ingresos (periodo)"
                  value={stats.nuevos_ingresos_periodo}
                  icon={<UserPlus size={28} />}
                  trend="Por fecha de alta"
                  info="Atendidos en el periodo cuya fecha de alta cae dentro del mismo rango de fechas."
                  accentColor="border-l-aebnl-accent"
                />
                <StatsCard
                  label="Promedio personas/mes"
                  value={
                    mesesEnPeriodo
                      ? Math.round(
                          stats.personas_atendidas_por_mes.reduce(
                            (acc, p) => acc + p.personas_atendidas,
                            0,
                          ) / mesesEnPeriodo,
                        )
                      : 0
                  }
                  icon={<TrendingUp size={28} />}
                  trend={`En ${mesesEnPeriodo} mes${mesesEnPeriodo === 1 ? "" : "es"} del periodo`}
                  info="Promedio de personas únicas atendidas por mes en el periodo; cada folio cuenta una sola vez por mes."
                  accentColor="border-l-aebnl-gold"
                  trendColor="text-aebnl-gold"
                />
              </div>

              <div className="card mb-6">
                <div className="card-header">
                  <span className="card-title">Personas atendidas por mes</span>
                  <span className="text-xs text-aebnl-text-muted">Cada folio cuenta una sola vez por mes</span>
                </div>
                <div className="p-6">
                  {chartMeses.length > 0 ? (
                    <BarChart data={chartMeses} />
                  ) : (
                    <p className="text-sm text-aebnl-text-muted text-center">Sin datos de servicios en el periodo.</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                <DistribucionBarras
                  titulo="Distribución por municipio / ciudad"
                  items={stats.distribucion_municipio}
                  vacio="Sin municipios registrados."
                />
                <DistribucionBarras
                  titulo="Etapas de vida"
                  items={stats.distribucion_etapa_vida}
                  vacio="Sin datos de edad."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                <DistribucionBarras
                  titulo="Género"
                  items={stats.distribucion_genero}
                  vacio="Sin datos de género."
                />
                <DistribucionBarras
                  titulo="Residencia: N.L. vs foráneos"
                  items={stats.residencia_nl_vs_foraneos}
                  vacio="Sin datos de residencia."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <DistribucionBarras
                  titulo="CURP — entidad de nacimiento"
                  items={stats.curp_por_entidad_nacimiento}
                  vacio="Sin datos de CURP."
                />
                <DistribucionBarras
                  titulo="Nacionalidad (según código CURP)"
                  items={stats.nacionalidad_curp}
                  vacio="Sin datos."
                />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="card mb-7">
        <div className="card-header">
          <span className="card-title">Beneficiarios recientes</span>
          <span className="card-link flex items-center gap-1">
            Ver todos <ArrowRight size={14} />
          </span>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="table-header">Beneficiario</th>
              <th className="table-header">CURP</th>
              <th className="table-header">Diagnóstico</th>
              <th className="table-header">Membresía</th>
              <th className="table-header">Última visita</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={5} className="table-cell text-center text-aebnl-text-muted">
                Sin registros recientes.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
