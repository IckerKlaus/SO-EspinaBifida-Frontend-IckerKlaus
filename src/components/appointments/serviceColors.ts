export const SERVICE_COLORS = [
  { bg: "bg-sky-100", border: "border-sky-400", text: "text-sky-900", dot: "bg-sky-500" },
  { bg: "bg-amber-100", border: "border-amber-400", text: "text-amber-900", dot: "bg-amber-500" },
  { bg: "bg-emerald-100", border: "border-emerald-400", text: "text-emerald-900", dot: "bg-emerald-500" },
  { bg: "bg-violet-100", border: "border-violet-400", text: "text-violet-900", dot: "bg-violet-500" },
  { bg: "bg-rose-100", border: "border-rose-400", text: "text-rose-900", dot: "bg-rose-500" },
  { bg: "bg-cyan-100", border: "border-cyan-400", text: "text-cyan-900", dot: "bg-cyan-500" },
  { bg: "bg-orange-100", border: "border-orange-400", text: "text-orange-900", dot: "bg-orange-500" },
  { bg: "bg-lime-100", border: "border-lime-400", text: "text-lime-900", dot: "bg-lime-500" },
] as const;

export type ServiceColor = (typeof SERVICE_COLORS)[number];

export function colorForTipoServicio(id: number): ServiceColor {
  const n = SERVICE_COLORS.length;
  const idx = (((Number(id) || 0) % n) + n) % n;
  return SERVICE_COLORS[idx];
}
