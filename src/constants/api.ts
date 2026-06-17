import { DEFAULT_BACKEND_ORIGIN } from "@constants/envDefaults";

/** Base del API FastAPI (sin barra final). Prioridad: `VITE_API_BASE_URL` → valor por defecto de producción. */
const raw = import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_BACKEND_ORIGIN;

export const API_BASE_URL = raw.replace(/\/$/, "");

/** Alineado con `BeneficiaryListRow` (API): `BeneficiaryResponse` + membresía. */
export type BeneficiaryListRow = {
  folio: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string | null;
  genero: string;
  fecha_nacimiento: string;
  id_estado_nacimiento: number;
  curp: string;
  tipo_cuota: string;
  fecha_alta: string;
  fecha_creacion: string;
  membresia_vigente: boolean;
  membresia_vence: string | null;
  ciudad_nacimiento?: string | null;
  fotografia_url?: string | null;
  fecha_modificacion?: string | null;
  /** Dirección y contacto (mismo esquema que registro de beneficiario). */
  calle_numero?: string | null;
  colonia?: string | null;
  ciudad?: string | null;
  id_estado_residencia?: number | null;
  tel_celular?: string | null;
  tel_casa?: string | null;
  tel_trabajo?: string | null;
  correo_electronico?: string | null;
  contacto_emergencia_nombre?: string | null;
  contacto_emergencia_tel?: string | null;
  /** Si el API lo envía; si no, la credencial puede usar `correo_electronico` como respaldo. */
  contacto_emergencia_correo?: string | null;
  tipo_sangre?: string | null;
  usa_valvula?: string | null;
  hospital?: string | null;
  notas?: string | null;
  nombre_padre?: string | null;
  nombre_madre?: string | null;
  /** Texto libre si el API lo envía. */
  padecimiento?: string | null;
  /** Catálogo clínico (p. ej. MIELOMENINGOCELE); el API usa `tipo_espina_bifida`. */
  tipo_espina_bifida?: string | null;
  [key: string]: unknown;
};
