/** HU-06: schemas de pagos, fondos de donativo y ajustes alineados al backend. */

export const METODO_PAGO = ["EFECTIVO", "TARJETA", "TRANSFERENCIA"] as const;
export type MetodoPago = (typeof METODO_PAGO)[number];

export const METODO_PAGO_LABEL: Record<MetodoPago, string> = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  TRANSFERENCIA: "Transferencia",
};

export const TIPO_CONCEPTO_PAGO = [
  "CONSULTA",
  "ESTUDIO",
  "MEDICAMENTO",
  "MATERIAL_CATETERISMO",
  "COMODATO_EQUIPO_MEDICO",
  "MEMBRESIA",
] as const;
export type TipoConceptoPago = (typeof TIPO_CONCEPTO_PAGO)[number];

export const TIPO_CONCEPTO_LABEL: Record<TipoConceptoPago, string> = {
  CONSULTA: "Consulta",
  ESTUDIO: "Estudio",
  MEDICAMENTO: "Medicamento",
  MATERIAL_CATETERISMO: "Material de cateterismo",
  COMODATO_EQUIPO_MEDICO: "Comodato de equipo médico",
  MEMBRESIA: "Membresía",
};

export type DonationFund = {
  id_fondo: number;
  nombre: string;
  saldo_actual: string;
  activo: "S" | "N";
  observaciones: string | null;
  fecha_creacion: string;
};

export type DonationFundCreatePayload = {
  nombre: string;
  saldo_actual?: string | number;
  observaciones?: string | null;
};

export type DonationFundUpdatePayload = Partial<{
  saldo_actual: string | number;
  activo: "S" | "N";
  observaciones: string | null;
}>;

export type CreatePaymentPayload = {
  fecha_pago: string;
  metodo_pago: MetodoPago;
  tipo_concepto: TipoConceptoPago;
  concepto: string;
  monto: string | number;
  curp?: string;
  folio?: number;
  id_fondo_donativo?: number | null;
  monto_donativo?: string | number;
  id_servicio?: number | null;
  id_membresia?: number | null;
  observaciones?: string | null;
};

export type PaymentResponse = {
  id_pago: number;
  curp: string;
  folio: number;
  nombres_completos: string;
  fecha_pago: string;
  metodo_pago: MetodoPago;
  tipo_concepto: TipoConceptoPago;
  concepto: string;
  monto: string;
  monto_donativo: string;
  monto_beneficiario: string;
  id_fondo_donativo: number | null;
  fondo_donativo_nombre: string | null;
  id_servicio: number | null;
  id_membresia: number | null;
  observaciones: string | null;
  fecha_creacion: string;
  saldo_fondo_despues: string | null;
  ajuste_total: string;
  monto_efectivo_final: string;
};

export type PaymentListRow = {
  id_pago: number;
  curp: string;
  folio: number;
  nombres_completos: string;
  fecha_pago: string;
  metodo_pago: MetodoPago;
  tipo_concepto: TipoConceptoPago;
  concepto: string;
  monto: string;
  monto_donativo: string;
  monto_beneficiario: string;
  id_fondo_donativo: number | null;
  fondo_donativo_nombre: string | null;
  ajuste_total: string;
  monto_efectivo_final: string;
  fecha_creacion: string;
};

export type PaymentListResponse = {
  items: PaymentListRow[];
  total_monto: string;
  total_donativo: string;
  registros: number;
};

export type PaymentListParams = Partial<{
  folio: number;
  tipo_concepto: TipoConceptoPago;
  fecha_desde: string;
  fecha_hasta: string;
}>;

export type AdjustmentCreatePayload = {
  monto_ajuste: string | number;
  justificacion: string;
};

export type AdjustmentResponse = {
  id_ajuste: number;
  id_pago: number;
  monto_ajuste: string;
  justificacion: string;
  id_usuario: number | null;
  fecha_creacion: string;
};

export type CuotaOrigen = "SERVICIO" | "MEMBRESIA";

export type CuotaPendienteAlerta = {
  curp: string;
  folio: number;
  nombres_completos: string;
  tipo_cuota: string;
  tipo_origen: CuotaOrigen;
  id_servicio: number | null;
  id_membresia: number | null;
  tipo_concepto: TipoConceptoPago;
  fecha_servicio: string;
  tipo_servicio: string;
  importe_servicio: string;
  monto_pagado: string;
  saldo_pendiente: string;
  dias_pendiente: number;
};

export type CuotaPendienteResponse = {
  items: CuotaPendienteAlerta[];
  total_saldo_pendiente: string;
  registros: number;
};
