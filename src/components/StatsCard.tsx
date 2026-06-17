import { useId, useState, type ReactNode } from "react";
import { Info } from "lucide-react";

interface StatsCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  trend?: string;
  info?: string;
  accentColor: string; // Tailwind border-l color class, e.g. "border-l-aebnl-accent"
  trendColor?: string; // Tailwind text color class
}

function StatCardInfo({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <div className="absolute top-3 right-3">
      <button
        type="button"
        className="rounded-full p-1 text-aebnl-text-muted hover:text-aebnl-primary hover:bg-aebnl-bg
                   focus:outline-none focus-visible:ring-2 focus-visible:ring-aebnl-accent"
        aria-label={`Información sobre ${label}`}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onClick={() => setOpen((v) => !v)}
        onBlur={(e) => {
          if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node | null)) {
            setOpen(false);
          }
        }}
      >
        <Info size={18} strokeWidth={2.25} aria-hidden />
      </button>
      {open && (
        <div
          id={tooltipId}
          role="tooltip"
          className="absolute right-0 top-full z-20 mt-1.5 w-[min(16rem,calc(100vw-3rem))] rounded-xl border border-aebnl-border
                     bg-white px-3 py-2.5 text-[12px] leading-snug text-aebnl-text-muted shadow-lg"
        >
          {text}
        </div>
      )}
    </div>
  );
}

export default function StatsCard({
  label,
  value,
  icon,
  trend,
  info,
  accentColor,
  trendColor = "text-aebnl-success",
}: StatsCardProps) {
  return (
    <div className={`stat-card relative border-l-[6px] ${accentColor}`}>
      {info && <StatCardInfo label={label} text={info} />}
      {icon && <div className="text-[28px] mb-2">{icon}</div>}
      <div className="text-[32px] font-extrabold text-aebnl-primary leading-none tracking-[-0.03em]">
        {value}
      </div>
      <div className="text-[13px] text-aebnl-text-muted mt-1 font-medium">{label}</div>
      {trend && (
        <div className={`text-xs font-semibold mt-1.5 ${trendColor}`}>{trend}</div>
      )}
    </div>
  );
}
