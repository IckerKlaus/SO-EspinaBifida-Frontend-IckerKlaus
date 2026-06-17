import type { BeneficiaryListRow } from "@schemas/beneficiaryList";

export const PATIENT_FILTERS = ["Todos", "Activa", "Por vencer", "Inactiva"] as const;

export function fullName(b: BeneficiaryListRow): string {
  return [b.nombres, b.apellido_paterno, b.apellido_materno]
    .filter((x) => x && String(x).trim())
    .join(" ");
}

export function ageFromBirth(iso: string): number {
  const birth = new Date(`${iso}T12:00:00`);
  const t = new Date();
  let a = t.getFullYear() - birth.getFullYear();
  const m = t.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < birth.getDate())) {
    a--;
  }
  return a;
}

/** Coherente con filtros y `Badge`: derivado de membresía (API). */
export function rowStatus(row: BeneficiaryListRow): string {
  if (!row.membresia_vigente) {
    return "Inactiva";
  }
  if (row.membresia_vence) {
    const end = new Date(`${row.membresia_vence}T12:00:00`);
    const days = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
    if (days >= 0 && days <= 30) {
      return "Por vencer";
    }
  }
  return "Activa";
}
