import type { ConteoEtiqueta } from "@schemas/statistics";

export default function DistribucionBarras({
  titulo,
  items,
  vacio,
}: {
  titulo: string;
  items: ConteoEtiqueta[];
  vacio: string;
}) {
  const max = Math.max(...items.map((i) => i.total), 1);
  if (!items.length) {
    return (
      <div className="card">
        <div className="card-header">
          <span className="card-title">{titulo}</span>
        </div>
        <div className="p-6 text-center text-sm text-aebnl-text-muted">{vacio}</div>
      </div>
    );
  }
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">{titulo}</span>
      </div>
      <div className="p-6 space-y-3 max-h-[280px] overflow-y-auto">
        {items.map((d) => (
          <div key={d.etiqueta}>
            <div className="flex justify-between mb-1 text-[12px] font-semibold gap-2">
              <span className="truncate" title={d.etiqueta}>
                {d.etiqueta}
              </span>
              <span className="text-aebnl-primary shrink-0">{d.total}</span>
            </div>
            <div className="h-2 rounded bg-aebnl-bg">
              <div
                className="h-full rounded bg-aebnl-accent"
                style={{ width: `${(d.total / max) * 100}%`, transition: "width 0.4s ease" }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
