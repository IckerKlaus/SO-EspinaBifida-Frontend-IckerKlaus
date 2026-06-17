import type { TipoServicio } from "@schemas/providedServices";

export const TIPOS_CON_MOVIMIENTO_INVENTARIO = [
  "MEDICAMENTO",
  "MATERIAL_CATETERISMO",
  "COMODATO_EQUIPO_MEDICO",
] as const;

/** Misma regla que los badges de la tabla: negativo, cero, bajo (1–5), resto OK. */
export function stockLevel(qty: number): "negativo" | "cero" | "bajo" | "ok" {
  if (qty < 0) return "negativo";
  if (qty === 0) return "cero";
  if (qty <= 5) return "bajo";
  return "ok";
}

export function stockInsuficiente(
  disponible: number,
  solicitado: number,
): string | null {
  if (solicitado > disponible) {
    return `Existencias insuficientes. Disponible: ${disponible}, solicitado: ${solicitado}.`;
  }
  return null;
}

export function tipoServicioDescuentaInventario(tipo: TipoServicio): boolean {
  return (TIPOS_CON_MOVIMIENTO_INVENTARIO as readonly string[]).includes(tipo);
}
