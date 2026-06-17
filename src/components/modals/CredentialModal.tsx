import { useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { XCircle } from "lucide-react";
import type { BeneficiaryListRow } from "@constants/api";
import { printCredential } from "@components/credential/openCredentialPrint";

interface CredentialModalProps {
  onClose: () => void;
  /** Beneficiario seleccionado: mismo objeto que en la lista (folio + datos para la vista previa). */
  beneficiary: BeneficiaryListRow;
}

const btnClass =
  "w-full py-3.5 rounded-2xl border-none font-extrabold text-[15px] transition-colors " +
  "text-center inline-flex items-center justify-center box-border disabled:cursor-not-allowed disabled:opacity-60";

function fullName(b: BeneficiaryListRow): string {
  return [b.nombres, b.apellido_paterno, b.apellido_materno]
    .filter((x) => x && String(x).trim())
    .join(" ");
}

function formatVigencia(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(`${iso}T12:00:00`);
    return d.toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "—";
  }
}

export default function CredentialModal({ onClose, beneficiary: b }: CredentialModalProps) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const id = Number(b.folio);
  const name = fullName(b);
  const statusLabel = b.membresia_vigente ? "Activa" : "Inactiva";

  function handleOpenPrint() {
    if (!Number.isFinite(id) || id <= 0) {
      setErr("Folio de beneficiario no válido.");
      return;
    }
    setErr(null);
    setBusy(true);
    try {
      printCredential(b);
    } catch (e) {
      setErr(getUserFriendlyErrorMessage(e, "No se pudo iniciar la impresión."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-overlay p-3 sm:p-4 overflow-hidden"
      onClick={onClose}
    >
      <div
        className="relative mx-auto w-full max-w-[400px] overflow-visible rounded-[26px] bg-white shadow-[0_10px_40px_rgba(0,0,0,0.2)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="credential-modal-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-[50] flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-none bg-white/20 text-white transition-colors hover:bg-white/35"
          aria-label="Cerrar"
        >
          <XCircle size={22} className="shrink-0" strokeWidth={2} />
        </button>

        <div className="h-[78px] shrink-0 rounded-t-[26px] bg-aebnl-primary sm:h-[84px]" />

        <div className="relative z-20 -mt-[44px] px-7 pb-6 text-center sm:-mt-[46px]">
          <div
            className="relative z-30 mx-auto flex h-[84px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-full border-[5px] border-white bg-white sm:h-[92px] sm:w-[92px]"
            style={{ boxShadow: "0 4px 14px rgba(0,0,0,0.12)" }}
          >
            <span className="text-3xl font-extrabold text-aebnl-primary sm:text-[2rem]">
              {(name[0] ?? b.nombres?.[0] ?? "?").toUpperCase()}
            </span>
          </div>

          <h2
            id="credential-modal-title"
            className="mt-4 text-xl font-black leading-tight text-aebnl-primary sm:text-[1.35rem]"
          >
            {name}
          </h2>
          <div className="mt-1.5 text-sm font-bold tracking-wide text-aebnl-primary-light">
            Folio {b.folio}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 text-left">
            <div className="rounded-xl bg-aebnl-bg p-3">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-aebnl-text-muted">
                Vigencia
              </div>
              <div className="mt-1 text-sm font-extrabold text-aebnl-primary">
                {formatVigencia(b.membresia_vence)}
              </div>
            </div>
            <div className="rounded-xl bg-aebnl-bg p-3">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-aebnl-text-muted">
                Estatus
              </div>
              <div
                className={`mt-1 text-sm font-extrabold ${
                  b.membresia_vigente ? "text-aebnl-success" : "text-aebnl-text-muted"
                }`}
              >
                {statusLabel}
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-aebnl-bg px-4 py-3 text-left">
            <div className="text-[11px] font-extrabold uppercase tracking-wide text-aebnl-text-muted">
              CURP
            </div>
            <div className="mt-1 font-mono text-sm font-bold tracking-wide text-aebnl-primary">{b.curp}</div>
          </div>

          {err ? (
            <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-left text-xs font-semibold text-red-800">
              {err}
            </p>
          ) : null}

          <div className="mt-5">
            <button
              type="button"
              disabled={busy}
              onClick={handleOpenPrint}
              className={`${btnClass} cursor-pointer bg-aebnl-primary text-white hover:bg-aebnl-primary-light`}
              style={{ fontFamily: "inherit" }}
            >
              {busy ? "Preparando…" : "Imprimir credencial"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
