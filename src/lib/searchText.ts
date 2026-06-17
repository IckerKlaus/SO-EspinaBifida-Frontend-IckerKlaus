/**
 * Normaliza texto para búsqueda en vivo: quita acentos, pasa a minúsculas y
 * recorta espacios. Permite que "González" coincida con "gonzalez".
 */
export function normalizeForSearch(value: string | number | null | undefined): string {
  if (value == null) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
