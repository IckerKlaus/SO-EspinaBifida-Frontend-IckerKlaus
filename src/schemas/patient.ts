export type Patient = {
  nombres: string;
  apellido_paterno: string;
  apellido_materno?: string;
  genero: "M" | "F";
  fecha_nacimiento: string; // ISO date string: "YYYY-MM-DD"
  ciudad_nacimiento?: string;
  id_estado_nacimiento: number;
  fotografia_url?: string;
  curp: string;
  calle_numero?: string;
  colonia?: string;
  ciudad?: string;
  id_estado_residencia?: number;
  codigo_postal?: string;
  tel_celular?: string;
  tel_casa?: string;
  tel_trabajo?: string;
  correo_electronico?: string;
  contacto_emergencia_nombre?: string;
  contacto_emergencia_tel?: string;
  tipo_cuota: "A" | "B";
  notas?: string;
  tipo_sangre?: string;
  usa_valvula?: "SI" | "NO";
  hospital?: string;
  id_usuario_registro?: number;
};
