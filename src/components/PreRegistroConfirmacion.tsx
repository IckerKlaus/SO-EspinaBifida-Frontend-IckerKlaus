import { CheckCircle2 } from "lucide-react";

interface PreRegistroConfirmacionProps {
  folio: string;
  mensaje: string;
  onVolver: () => void;
}

export default function PreRegistroConfirmacion({
  folio,
  mensaje,
  onVolver,
}: PreRegistroConfirmacionProps) {
  return (
    <div className="rounded-[20px] border-2 border-aebnl-border border-l-[5px] border-l-aebnl-success bg-white p-8 md:p-10 text-center">
      <div className="flex justify-center mb-4">
        <CheckCircle2 className="w-14 h-14 text-aebnl-success" aria-hidden />
      </div>
      <h2 className="text-2xl md:text-3xl font-extrabold text-aebnl-primary tracking-[-0.03em] mb-2">
        Pre-registro recibido
      </h2>
      <p className="text-aebnl-text-muted text-base mb-8 max-w-lg mx-auto leading-relaxed">{mensaje}</p>
      <div className="bg-aebnl-bg rounded-[20px] border-2 border-aebnl-border py-6 px-4 mb-8">
        <p className="text-xs font-bold text-aebnl-text-muted uppercase tracking-[0.08em] mb-2">
          Tu folio
        </p>
        <p
          className="text-2xl md:text-3xl font-extrabold text-aebnl-primary tracking-wide break-all"
          data-testid="folio-pre-registro"
        >
          {folio}
        </p>
        <p className="text-sm text-aebnl-text-muted mt-3 font-semibold">
          Guarda o captura esta clave; la solicitarán en tu proceso de ingreso.
        </p>
      </div>
      <button
        type="button"
        onClick={onVolver}
        className="w-full max-w-md mx-auto py-4 rounded-[30px] border-2 border-aebnl-border-strong
                   bg-white text-aebnl-primary text-lg font-extrabold cursor-pointer
                   transition-all duration-200 hover:border-aebnl-primary"
        style={{ fontFamily: "inherit" }}
      >
        Registrar otro / Volver
      </button>
    </div>
  );
}
