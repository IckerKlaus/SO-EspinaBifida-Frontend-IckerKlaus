import { colorForTipoServicio } from "@components/appointments/serviceColors";

type Props = {
  idTipoServicio: number;
  label: string;
  className?: string;
};

export default function TipoServicioColorLabel({ idTipoServicio, label, className = "" }: Props) {
  const color = colorForTipoServicio(idTipoServicio);
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] ${className}`.trim()}>
      <span
        className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${color.dot}`}
        aria-hidden
      />
      {label}
    </span>
  );
}
