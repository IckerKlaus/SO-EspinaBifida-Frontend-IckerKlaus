import { useMemo } from "react";
import type { CitaOut } from "@schemas/appointments";
import { colorForTipoServicio } from "@components/appointments/serviceColors";

export type CalendarViewMode = "Día" | "Semana" | "Mes";

const HOUR_START = 7;
const HOUR_END = 21;
const HOUR_PX = 56;
const HOUR_COL_W = "w-14";
const DAY_COL_MIN_W = "min-w-[110px]";

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function startOfWeek(d: Date): Date {
  const x = startOfDay(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(x, diff);
}

function startOfMonthGrid(d: Date): Date {
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  return startOfWeek(first);
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function fmtHourLabel(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}

function fmtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(11, 16);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function citaMinutes(c: CitaOut): { startMin: number; durMin: number } {
  const d = new Date(c.hora_inicio);
  const startMin = d.getHours() * 60 + d.getMinutes();
  const durMin = c.duracion_minutos ?? 30;
  return { startMin, durMin };
}

function citasOfDay(citas: CitaOut[], day: Date): CitaOut[] {
  return citas
    .filter((c) => sameDay(new Date(c.hora_inicio), day))
    .sort((a, b) => new Date(a.hora_inicio).getTime() - new Date(b.hora_inicio).getTime());
}

type Props = {
  view: CalendarViewMode;
  anchorDate: Date;
  citas: CitaOut[];
  onClickCita: (c: CitaOut) => void;
};

export default function CalendarView({ view, anchorDate, citas, onClickCita }: Props) {
  if (view === "Día") return <DayView day={anchorDate} citas={citas} onClickCita={onClickCita} />;
  if (view === "Semana") return <WeekView anchorDate={anchorDate} citas={citas} onClickCita={onClickCita} />;
  return <MonthView anchorDate={anchorDate} citas={citas} onClickCita={onClickCita} />;
}

function CitaBlock({
  c,
  onClick,
  topPx,
  heightPx,
}: {
  c: CitaOut;
  onClick: () => void;
  topPx: number;
  heightPx: number;
}) {
  const color = colorForTipoServicio(c.id_tipo_servicio);
  const cancelada = c.estatus === "CANCELADA";
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${c.descripcion_tipo_servicio ?? "Servicio"} · ${c.beneficiario_nombre ?? c.curp ?? ""}`}
      className={`absolute left-1 right-1 rounded-lg border-l-4 ${color.bg} ${color.border} ${color.text} px-2 py-1 text-left text-[11px] leading-tight shadow-sm hover:shadow-md hover:brightness-95 cursor-pointer overflow-hidden ${
        cancelada ? "opacity-50 line-through" : ""
      }`}
      style={{ top: `${topPx}px`, height: `${Math.max(heightPx, 22)}px` }}
    >
      <div className="font-bold truncate">{fmtTime(c.hora_inicio)}</div>
      <div className="truncate">{c.beneficiario_nombre ?? c.curp ?? `Folio ${c.folio}`}</div>
      <div className="truncate opacity-80">{c.descripcion_tipo_servicio ?? `#${c.id_tipo_servicio}`}</div>
    </button>
  );
}

function TimeGridColumn({
  day,
  citas,
  onClickCita,
}: {
  day: Date;
  citas: CitaOut[];
  onClickCita: (c: CitaOut) => void;
}) {
  const hours = HOUR_END - HOUR_START;
  const dayCitas = citasOfDay(citas, day);
  return (
    <div className="relative border-l border-aebnl-border" style={{ height: `${hours * HOUR_PX}px` }}>
      {Array.from({ length: hours }).map((_, i) => (
        <div
          key={i}
          className="border-b border-aebnl-border/60"
          style={{ height: `${HOUR_PX}px` }}
        />
      ))}
      {dayCitas.map((c) => {
        const { startMin, durMin } = citaMinutes(c);
        const offsetMin = startMin - HOUR_START * 60;
        if (offsetMin + durMin <= 0 || offsetMin >= hours * 60) return null;
        const topPx = (Math.max(offsetMin, 0) / 60) * HOUR_PX;
        const heightPx = (Math.min(durMin, hours * 60 - offsetMin) / 60) * HOUR_PX;
        return (
          <CitaBlock
            key={c.id_cita}
            c={c}
            onClick={() => onClickCita(c)}
            topPx={topPx}
            heightPx={heightPx}
          />
        );
      })}
    </div>
  );
}

function HoursColumn() {
  const hours = HOUR_END - HOUR_START;
  return (
    <div className={`${HOUR_COL_W} shrink-0 text-right pr-2 text-[11px] leading-none text-aebnl-text-muted`}>
      {Array.from({ length: hours }).map((_, i) => (
        <div
          key={i}
          style={{ height: `${HOUR_PX}px` }}
          className="relative"
        >
          <span className="absolute top-0 right-2 -translate-y-1/2">
            {fmtHourLabel(HOUR_START + i)}
          </span>
        </div>
      ))}
    </div>
  );
}

function DayView({
  day,
  citas,
  onClickCita,
}: {
  day: Date;
  citas: CitaOut[];
  onClickCita: (c: CitaOut) => void;
}) {
  const label = day.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <div>
      <div className="px-3 py-2 text-[13px] font-bold text-aebnl-primary capitalize">{label}</div>
      <div className="flex">
        <HoursColumn />
        <div className="flex-1 min-w-0">
          <TimeGridColumn day={day} citas={citas} onClickCita={onClickCita} />
        </div>
      </div>
    </div>
  );
}

function WeekView({
  anchorDate,
  citas,
  onClickCita,
}: {
  anchorDate: Date;
  citas: CitaOut[];
  onClickCita: (c: CitaOut) => void;
}) {
  const start = useMemo(() => startOfWeek(anchorDate), [anchorDate]);
  const days = useMemo(() => Array.from({ length: 7 }).map((_, i) => addDays(start, i)), [start]);
  const today = startOfDay(new Date());
  return (
    <div className="overflow-x-auto">
      <div className="min-w-max">
        <div className="flex">
          <div className={`${HOUR_COL_W} shrink-0`} />
          {days.map((d) => {
            const isToday = sameDay(d, today);
            return (
              <div
                key={d.toISOString()}
                className={`flex-1 ${DAY_COL_MIN_W} text-center text-[12px] font-bold py-2 border-l border-aebnl-border ${
                  isToday ? "text-aebnl-primary" : "text-aebnl-text-muted"
                }`}
              >
                <div className="uppercase">
                  {d.toLocaleDateString(undefined, { weekday: "short" })}
                </div>
                <div className={`text-lg ${isToday ? "text-aebnl-primary" : "text-aebnl-text"}`}>
                  {d.getDate()}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex">
          <HoursColumn />
          {days.map((d) => (
            <div key={d.toISOString()} className={`flex-1 ${DAY_COL_MIN_W}`}>
              <TimeGridColumn day={d} citas={citas} onClickCita={onClickCita} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MonthView({
  anchorDate,
  citas,
  onClickCita,
}: {
  anchorDate: Date;
  citas: CitaOut[];
  onClickCita: (c: CitaOut) => void;
}) {
  const gridStart = useMemo(() => startOfMonthGrid(anchorDate), [anchorDate]);
  const days = useMemo(
    () => Array.from({ length: 42 }).map((_, i) => addDays(gridStart, i)),
    [gridStart],
  );
  const month = anchorDate.getMonth();
  const today = startOfDay(new Date());
  const weekdays = useMemo(() => {
    const base = startOfWeek(new Date());
    return Array.from({ length: 7 }).map((_, i) =>
      addDays(base, i).toLocaleDateString(undefined, { weekday: "short" }),
    );
  }, []);

  return (
    <div>
      <div className="grid grid-cols-7 border-b border-aebnl-border">
        {weekdays.map((w) => (
          <div key={w} className="px-2 py-2 text-[11px] font-bold uppercase text-aebnl-text-muted text-center">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 grid-rows-6">
        {days.map((d) => {
          const inMonth = d.getMonth() === month;
          const isToday = sameDay(d, today);
          const dayCitas = citasOfDay(citas, d);
          const visible = dayCitas.slice(0, 3);
          const extra = dayCitas.length - visible.length;
          return (
            <div
              key={d.toISOString()}
              className={`min-h-[88px] border-l border-t border-aebnl-border p-1 flex flex-col gap-1 ${
                inMonth ? "bg-white" : "bg-aebnl-border/10 text-aebnl-text-muted"
              }`}
            >
              <div
                className={`text-[12px] font-bold ${
                  isToday
                    ? "inline-flex w-6 h-6 items-center justify-center rounded-full bg-aebnl-primary text-white"
                    : ""
                }`}
              >
                {d.getDate()}
              </div>
              {visible.map((c) => {
                const color = colorForTipoServicio(c.id_tipo_servicio);
                const cancelada = c.estatus === "CANCELADA";
                return (
                  <button
                    type="button"
                    key={c.id_cita}
                    onClick={() => onClickCita(c)}
                    title={`${c.descripcion_tipo_servicio ?? "Servicio"} · ${c.beneficiario_nombre ?? c.curp ?? ""}`}
                    className={`text-left text-[10px] leading-tight rounded px-1 py-0.5 border-l-2 truncate ${color.bg} ${color.border} ${color.text} hover:brightness-95 cursor-pointer ${
                      cancelada ? "opacity-50 line-through" : ""
                    }`}
                  >
                    {fmtTime(c.hora_inicio)} · {c.beneficiario_nombre ?? c.curp ?? `#${c.folio}`}
                  </button>
                );
              })}
              {extra > 0 && (
                <span className="text-[10px] text-aebnl-text-muted">+{extra} más</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
