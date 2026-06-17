// HU-12: schemas TS para el reporte demográfico (etapas de vida + filtros geográficos).

export type GrupoPoblacionalRow = {
  clave: string;
  etiqueta: string;
  edad_min: number;
  edad_max: number;
  total: number;
  porcentaje: number | string;
};

export type FiltrosDemograficos = {
  id_estado_residencia: number | null;
  nombre_estado: string | null;
  municipio: string | null;
  anio: number;
};

export type ReporteDemograficoResponse = {
  fecha_referencia: string;
  fecha_generacion: string;
  usuario_generador: string;
  filtros: FiltrosDemograficos;
  grupos: GrupoPoblacionalRow[];
  total_atendidos: number;
  leyenda_confidencialidad: string;
};

export type EntidadFederativaItem = {
  id_entidad: number;
  clave_entidad: string;
  nombre: string;
  abreviatura_curp: string;
};
