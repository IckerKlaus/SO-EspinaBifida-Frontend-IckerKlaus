import type { BeneficiaryListRow } from "@schemas/beneficiaryList";

/** Nombre completo del beneficiario: nombres + apellidos, sin huecos. */
export function beneficiarioFullName(b: BeneficiaryListRow): string {
  return [b.nombres, b.apellido_paterno, b.apellido_materno]
    .filter((x) => x && String(x).trim())
    .join(" ");
}
