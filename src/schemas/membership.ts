/** Cuerpo `POST /memberships` (fechas `YYYY-MM-DD`). */
export type CreateMembershipFormValues = {
  folio: number;
  fecha_inicio: string;
};

/** Respuesta `201` del API. */
export type MembershipResponse = {
  id_membresia: number;
  folio: number;
  fecha_inicio: string;
  fecha_vencimiento: string;
  fecha_creacion: string;
};

/** Fila de `GET /memberships`. */
export type MembershipListRow = {
  id_membresia: number;
  fecha_inicio: string;
  fecha_vencimiento: string;
  fecha_creacion: string;
  folio: number;
  beneficiario_nombre: string;
};
