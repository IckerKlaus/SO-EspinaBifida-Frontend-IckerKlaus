export type EspecialistaListItem = {
  id_especialista: number;
  nombre: string;
  especialidad?: string | null;
  activo: string;
  fecha_creacion?: string | null;
};

export type DisponibilidadVentana = {
  id_disponibilidad: number;
  id_especialista: number;
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
  activo: string;
};

export type DisponibilidadVentanaInput = {
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
};
