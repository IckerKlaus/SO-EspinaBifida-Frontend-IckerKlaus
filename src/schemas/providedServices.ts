/** Enum alineado con `POST /servicios-otorgados` y query `tipo_servicio`. */
export const TIPO_SERVICIO = [
  "CONSULTA",
  "ESTUDIO",
  "MEDICAMENTO",
  "MATERIAL_CATETERISMO",
  "COMODATO_EQUIPO_MEDICO",
] as const;

export type TipoServicio = (typeof TIPO_SERVICIO)[number];

export const TIPO_SERVICIO_LABEL: Record<TipoServicio, string> = {
  CONSULTA: "Consulta médica",
  ESTUDIO: "Estudio diagnóstico",
  MEDICAMENTO: "Medicamento",
  MATERIAL_CATETERISMO: "Material de cateterismo",
  COMODATO_EQUIPO_MEDICO: "Comodato (movilidad)",
};

/** Contexto breve para el personal (programa de espina bífida). */
export const TIPO_SERVICIO_HINT: Record<TipoServicio, string> = {
  CONSULTA:
    "Urología, neurología, psicología, gastroenterología y otras consultas del programa.",
  ESTUDIO:
    "Urodinámica, imagen urológica, laboratorio renal-urinario y estudios de seguimiento.",
  MEDICAMENTO:
    "Antibióticos, fármacos para vejiga neurogénica (p. ej. oxibutinina) y tratamiento general.",
  MATERIAL_CATETERISMO:
    "Sondas, lubricante, solución salina, pañales e insumos de cateterismo limpio.",
  COMODATO_EQUIPO_MEDICO:
    "Silla de ruedas, andadera, cojín antiescaras, férulas, bipedestación y equipo en préstamo.",
};

export type ProvidedServiceArticle = {
  id_articulo: number;
  clave_articulo: string;
  descripcion: string;
  cuota_recuperacion_a: string;
  cuota_recuperacion_b: string;
  cantidad_inventario: number;
};

export type CreateProvidedServicePayload =
  | {
      fecha_servicio: string;
      tipo_servicio: TipoServicio;
      id_articulo: number;
      cantidad: number;
      curp: string;
      observaciones?: string | null;
    }
  | {
      fecha_servicio: string;
      tipo_servicio: TipoServicio;
      id_articulo: number;
      cantidad: number;
      folio: number;
      observaciones?: string | null;
    };

/** Respuesta de alta (campos usados en UI; el backend puede enviar más). */
export type ProvidedServiceCreateResponse = {
  movimiento_inventario?: boolean;
  detalle?: {
    costo_unitario?: string;
    importe_total?: string;
  };
};

/** Fila de listado / reporte (estructura flexible por evolución del API). */
export type ProvidedServiceListItem = {
  id_servicio_otorgado?: number;
  fecha_servicio?: string;
  tipo_servicio?: string;
  curp?: string | null;
  folio?: number | string | null;
  descripcion_articulo?: string | null;
  clave_articulo?: string | null;
  cantidad?: number;
  costo_unitario?: string;
  importe?: string;
  importe_total_linea?: string;
};

export type ProvidedServiceListResponse = {
  items: ProvidedServiceListItem[];
  importe_total: string;
  registros: number;
};
