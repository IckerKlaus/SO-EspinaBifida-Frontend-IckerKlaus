export const REPORT_TIPO_SERVICIO = [
  "CONSULTA",
  "ESTUDIO",
  "MEDICAMENTO",
  "MATERIAL_CATETERISMO",
  "COMODATO_EQUIPO_MEDICO",
] as const;

export type ReportTipoServicio = (typeof REPORT_TIPO_SERVICIO)[number];

export type PeriodServiceReportServiceItem = {
  fecha_servicio: string;
  tipo_servicio: ReportTipoServicio;
  descripcion_tipo_servicio: string;
  descripcion_articulo: string;
  cantidad: number;
  importe_total: string;
};

export type PeriodServiceReportCurpRow = {
  curp: string;
  folio: number;
  nombres_completos: string;
  servicios: PeriodServiceReportServiceItem[];
  total_servicios: number;
  total_importe: string;
};

export type PeriodServiceReportResumenGlobal = {
  cant_credenciales: number;
  cant_servicios: number;
  exentos: number;
  cuota: number;
  hombres: number;
  mujeres: number;
  urbano: number;
  rural: number;
  lactantes: number;
  ninos: number;
  adolescentes: number;
  adultos: number;
};

export type PeriodServiceReportServicioRow = {
  cantidad: number;
  descripcion: string;
  unidad: string;
};

export type PeriodServiceReportCiudadRow = {
  cantidad: number;
  ciudad: string;
};

export type PeriodServiceReportEstudioRow = {
  cantidad: number;
  estudio: string;
};

export type PeriodServiceReportResponse = {
  fecha_desde: string;
  fecha_hasta: string;
  fecha_generacion: string;
  usuario_generador: string;
  resumen_global: PeriodServiceReportResumenGlobal;
  servicios: PeriodServiceReportServicioRow[];
  ciudades: PeriodServiceReportCiudadRow[];
  estudios: PeriodServiceReportEstudioRow[];
  curps_atendidos: PeriodServiceReportCurpRow[];
};

const MES_ABBR = ["", "ene.", "feb.", "mar.", "abr.", "may.", "jun.", "jul.", "ago.", "sep.", "oct.", "nov.", "dic."];

/** Formato institucional DD/mmm./AA */
export function fmtFechaPapel(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const yy = String(y).slice(-2);
  const mm = MES_ABBR[m] ?? String(m);
  return `${String(d).padStart(2, "0")}/${mm}/${yy}`;
}
