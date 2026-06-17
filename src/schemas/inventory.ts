/** Schemas de inventario: artículos y movimientos de stock. */

export const TIPO_MOVIMIENTO = ["ENTRADA", "SALIDA"] as const;
export type TipoMovimiento = (typeof TIPO_MOVIMIENTO)[number];

export const TIPO_MOVIMIENTO_LABEL: Record<TipoMovimiento, string> = {
  ENTRADA: "Entrada",
  SALIDA: "Salida",
};

export type InventoryItem = {
  id_articulo: number;
  clave_articulo: string;
  descripcion: string;
  unidad_abreviatura: string | null;
  cuota_recuperacion_a: string | null;
  cantidad_inventario: number;
  activo: string;
  fecha_creacion: string;
  fecha_modificacion: string | null;
};

export type InventoryListResponse = {
  items: InventoryItem[];
  total: number;
};

export type MovimientoCreatePayload = {
  id_articulo: number;
  tipo_movimiento: TipoMovimiento;
  cantidad: number;
  observaciones?: string | null;
};

export type MovimientoResponse = {
  id_movimiento: number;
  id_articulo: number;
  articulo_descripcion: string;
  tipo_movimiento: string;
  cantidad: number;
  cantidad_anterior: number;
  cantidad_posterior: number;
  fecha_movimiento: string;
  id_usuario: number | null;
  observaciones: string | null;
};

export type MovimientoListResponse = {
  items: MovimientoResponse[];
  total: number;
};
