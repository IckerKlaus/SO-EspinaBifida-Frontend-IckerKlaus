/**
 * Abreviaturas por `id` de entidad federativa (mismo orden que `cat_entidad_federativa` / registro).
 */
const ABBREV_BY_ID: Record<number, string> = {
  1: "Ags.",
  2: "B.C.",
  3: "B.C.S.",
  4: "Camp.",
  5: "Coah.",
  6: "Col.",
  7: "Chis.",
  8: "Chih.",
  9: "CDMX",
  10: "Dur.",
  11: "Gto.",
  12: "Gro.",
  13: "Hgo.",
  14: "Jal.",
  15: "Méx.",
  16: "Mich.",
  17: "Mor.",
  18: "Nay.",
  19: "N.L.",
  20: "Oax.",
  21: "Pue.",
  22: "Qro.",
  23: "Q. Roo",
  24: "S.L.P.",
  25: "Sin.",
  26: "Son.",
  27: "Tab.",
  28: "Tamps.",
  29: "Tlax.",
  30: "Ver.",
  31: "Yuc.",
  32: "Zac.",
  33: "Ext.",
};

export function estadoAbbrev(id: number | null | undefined): string {
  if (id == null || !Number.isFinite(id)) return "—";
  const n = Math.trunc(Number(id));
  return ABBREV_BY_ID[n] ?? "—";
}
