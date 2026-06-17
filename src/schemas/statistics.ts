/** Respuesta de `GET /estadisticas/resumen` (snake_case del backend). */

export type ConteoEtiqueta = {
  etiqueta: string;
  total: number;
};

export type PuntoSerieMensual = {
  anio: number;
  mes: number;
  etiqueta: string;
  personas_atendidas: number;
};

export type EstadisticasResumen = {
  fecha_desde: string;
  fecha_hasta: string;
  id_estado_residencia_filtro: number | null;
  ciudad_filtro: string | null;
  pacientes_activos: number;
  nuevos_ingresos_periodo: number;
  total_personas_atendidas: number;
  personas_atendidas_por_mes: PuntoSerieMensual[];
  distribucion_genero: ConteoEtiqueta[];
  distribucion_etapa_vida: ConteoEtiqueta[];
  residencia_nl_vs_foraneos: ConteoEtiqueta[];
  distribucion_municipio: ConteoEtiqueta[];
  curp_por_entidad_nacimiento: ConteoEtiqueta[];
  nacionalidad_curp: ConteoEtiqueta[];
  nota_municipio: string;
};

/** Periodo por defecto: 12 meses calendario terminando hoy (alineado con el backend). */
export function defaultEstadisticasPeriod(ref: Date = new Date()): {
  fechaDesde: string;
  fechaHasta: string;
} {
  const y = ref.getFullYear();
  const m = ref.getMonth();
  let startMonth = m - 11;
  let startYear = y;
  while (startMonth < 0) {
    startMonth += 12;
    startYear -= 1;
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    fechaDesde: `${startYear}-${pad(startMonth + 1)}-01`,
    fechaHasta: `${y}-${pad(m + 1)}-${pad(ref.getDate())}`,
  };
}
