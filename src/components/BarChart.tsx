interface BarChartProps {
  data: { label: string; value: number }[];
}

export default function BarChart({ data }: BarChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="flex items-end gap-4 h-[160px] pt-5">
      {data.map((d, i) => {
        const h = (d.value / max) * 100;
        const isLast = i === data.length - 1;
        return (
          <div key={d.label} className="flex-1 flex flex-col items-center h-full justify-end">
            <div
              className="w-full rounded-t-lg relative flex flex-col items-center justify-start transition-[height] duration-500"
              style={{
                height: `${h}%`,
                background: isLast
                  ? "linear-gradient(180deg, #f3ad1a 0%, #e09a08 100%)"
                  : "linear-gradient(180deg, #9cd6f6 0%, #0a5a8a 100%)",
              }}
            >
              {h > 30 && (
                <span className="text-xs font-extrabold text-white absolute top-2">
                  {d.value}
                </span>
              )}
            </div>
            <span className="text-[11px] text-aebnl-text-muted text-center mt-2 font-semibold">
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
