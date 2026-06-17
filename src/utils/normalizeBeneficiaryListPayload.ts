/**
 * GET /beneficiaries puede devolver un arreglo JSON o un objeto envolvente (paginación, wrapper, etc.).
 */
export function normalizeBeneficiaryListPayload(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    const keys = ["items", "data", "beneficiaries", "results", "rows"] as const;
    for (const k of keys) {
      const v = o[k];
      if (Array.isArray(v)) return v;
      if (v && typeof v === "object" && !Array.isArray(v)) {
        const inner = v as Record<string, unknown>;
        for (const k2 of keys) {
          const v2 = inner[k2];
          if (Array.isArray(v2)) return v2;
        }
      }
    }
  }
  return [];
}
