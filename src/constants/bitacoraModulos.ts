/**
 * Opciones del filtro «Módulo» en Bitácora. Los `value` coinciden con el campo `modulo`
 * que envía el API al registrar auditoría (`registrar_bitacora`).
 */
export const BITACORA_MODULO_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Todos los módulos" },
  { value: "BENEFICIARIOS", label: "Beneficiarios" },
  { value: "CITAS", label: "Citas" },
  { value: "COMODATO", label: "Comodato" },
  { value: "CONTABILIDAD", label: "Contabilidad" },
  { value: "INVENTARIO", label: "Inventario" },
  { value: "MEMBRESIAS", label: "Membresías" },
  { value: "SERVICIOS", label: "Servicios otorgados" },
];
