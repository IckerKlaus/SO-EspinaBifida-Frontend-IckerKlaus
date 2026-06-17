interface ProgressBarProps {
  percentage: number;
  height?: number;
}

export default function ProgressBar({ percentage, height = 7 }: ProgressBarProps) {
  const capped = Math.min(Math.max(percentage, 0), 100);
  const color =
    capped < 30 ? "bg-aebnl-danger" : capped < 60 ? "bg-aebnl-warning" : "bg-aebnl-success";

  return (
    <div className="rounded bg-aebnl-bg relative overflow-hidden w-full" style={{ height }}>
      <div
        className={`absolute left-0 top-0 h-full rounded ${color}`}
        style={{ width: `${capped}%` }}
      />
    </div>
  );
}
