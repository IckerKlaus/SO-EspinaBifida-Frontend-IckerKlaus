/** Aportaciones (donaciones entrantes) a fondos de donativo. */

export type DonationContribution = {
  id_aportacion: number;
  id_fondo: number;
  fondo_nombre: string;
  monto: string;
  fecha_aportacion: string;
  donante: string | null;
  observaciones: string | null;
  anulada: boolean;
  motivo_anulacion: string | null;
  fecha_creacion: string;
  saldo_fondo_despues: string | null;
};

export type CreateDonationPayload = {
  monto: string | number;
  fecha_aportacion: string;
  donante?: string | null;
  observaciones?: string | null;
  /** Para aplicar a un fondo existente. */
  id_fondo?: number;
  /** Para crear un fondo nuevo sobre la marcha. */
  nombre_fondo_nuevo?: string;
  observaciones_fondo_nuevo?: string | null;
};

export type DonationListResponse = {
  items: DonationContribution[];
  total_aportado: string;
  registros: number;
};
