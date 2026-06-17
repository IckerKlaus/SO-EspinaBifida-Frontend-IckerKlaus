const statusClasses: Record<string, string> = {
  Activa: "badge-activa",
  "Por vencer": "badge-por-vencer",
  Inactiva: "badge-inactiva",
  Confirmada: "badge-confirmada",
  Pendiente: "badge-pendiente",
  Cancelada: "badge-cancelada",
  Info: "badge-info",
  Alerta: "badge-alerta",
  "Crítico": "badge-critico",
};

interface BadgeProps {
  status: string;
}

export default function Badge({ status }: BadgeProps) {
  const cls = statusClasses[status] ?? "badge-info";
  return <span className={`badge ${cls}`}>{status}</span>;
}
