export type BitacoraRow = {
  id_bitacora: number;
  id_usuario?: number | null;
  usuario_correo?: string | null;
  usuario_nombre?: string | null;
  modulo: string;
  tipo_accion: string;
  tabla_afectada?: string | null;
  id_registro?: number | null;
  descripcion?: string | null;
  datos_anteriores?: string | null;
  datos_nuevos?: string | null;
  fecha_hora: string;
  ip_origen?: string | null;
};

export type BitacoraListResponse = {
  items: BitacoraRow[];
  total: number;
};

export type ListBitacoraParams = {
  modulo?: string;
  tipo_accion?: string;
  id_usuario?: number;
  fecha_desde?: string;
  fecha_hasta?: string;
  limit?: number;
  offset?: number;
};
