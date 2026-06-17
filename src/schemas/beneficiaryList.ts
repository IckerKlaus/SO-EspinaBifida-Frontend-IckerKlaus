/** Listado UI: `BeneficiaryResponse` + membresía (GET /beneficiaries). */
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
  hospital?: string | null;
  usa_valvula?: string | null;
  tel_celular?: string | null;
  tel_casa?: string | null;
  tel_trabajo?: string | null;
  correo_electronico?: string | null;
  tipo_sangre?: string | null;
  padecimiento?: string | null;
  tipo_espina_bifida?: string | null;
  notas?: string | null;
};
