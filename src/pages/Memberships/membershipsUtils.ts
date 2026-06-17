import type { MembershipListRow } from "@schemas/membership";

/** Fecha local `YYYY-MM-DD` (coherente con inputs `type="date"`). */
export function todayYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Misma lógica que `rowStatus` en beneficiarios: vigencia por rango + ventana 30 días. */
export function membershipRowStatus(
  row: Pick<MembershipListRow, "fecha_inicio" | "fecha_vencimiento">,
): "Activa" | "Por vencer" | "Inactiva" {
  const today = todayYmd();
  if (row.fecha_inicio > today || row.fecha_vencimiento < today) {
    return "Inactiva";
  }
  const end = new Date(`${row.fecha_vencimiento}T12:00:00`);
  const days = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  if (days >= 0 && days <= 30) {
    return "Por vencer";
  }
  return "Activa";
}

export function formatMembershipDate(iso: string): string {
  try {
    const d = new Date(`${iso}T12:00:00`);
    return d.toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return iso;
  }
}
