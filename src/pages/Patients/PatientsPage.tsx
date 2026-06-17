import { useCallback, useEffect, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { useNavigate } from "react-router-dom";
import { UserPlus, CreditCard, FileText, Upload } from "lucide-react";
import Badge from "@components/Badge";
import CredentialModal from "@components/modals/CredentialModal";
import ExpedienteModal from "@components/modals/ExpedienteModal";
import BulkImportBeneficiariesModal from "@components/modals/BulkImportBeneficiariesModal";
import { listBeneficiaries } from "@api/patient";
import type { BeneficiaryListRow } from "@schemas/beneficiaryList";
import { ageFromBirth, fullName, PATIENT_FILTERS, rowStatus } from "./patientsUtils";

export default function PatientsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("Todos");
  const [credentialBeneficiary, setCredentialBeneficiary] = useState<BeneficiaryListRow | null>(null);
  const [expBeneficiary, setExpBeneficiary] = useState<BeneficiaryListRow | null>(null);
  const [rows, setRows] = useState<BeneficiaryListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showBulkImport, setShowBulkImport] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setRows(await listBeneficiaries());
    } catch (e) {
      setRows([]);
      setLoadError(getUserFriendlyErrorMessage(e, "No se pudo cargar el listado de beneficiarios."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = rows.filter((p) => filter === "Todos" || rowStatus(p) === filter);

  return (
    <>
      {/* Header */}
      <div className="flex justify-between items-center mb-6 gap-4">
        <div className="flex gap-2.5 items-center">
          {PATIENT_FILTERS.map((f) => (
            <button
              key={f}
              className={`btn-filter ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex gap-2 items-center">
          <button
            className="btn-outline !px-6 !py-3.5 !rounded-[30px] !text-[15px] !font-extrabold"
            onClick={() => setShowBulkImport(true)}
          >
            <Upload size={18} /> Cargar beneficiarios
          </button>
          <button className="btn-primary" onClick={() => navigate("/beneficiarios/registrar")}>
            <UserPlus size={18} /> Registrar Beneficiario
          </button>
        </div>
      </div>

      {loadError ? (
        <div className="card p-8 text-center text-red-800">
          <p className="font-semibold">{loadError}</p>
          <button type="button" className="btn-outline mt-4" onClick={() => void load()}>
            Reintentar
          </button>
        </div>
      ) : null}

      {/* Patient cards */}
      {loading && !loadError ? (
        <div className="card p-12 text-center text-aebnl-text-muted">Cargando beneficiarios…</div>
      ) : null}

      {!loading && !loadError && filtered.length === 0 ? (
        <div className="card p-12 text-center text-aebnl-text-muted">
          No hay beneficiarios registrados. Usa el botón &quot;Registrar Beneficiario&quot; para agregar el primero.
        </div>
      ) : null}

      {!loading && !loadError
        ? filtered.map((p) => {
            const name = fullName(p);
            const status = rowStatus(p);
            return (
              <div
                key={p.folio}
                className="bg-white rounded-[20px] border-2 border-aebnl-border border-l-[5px]
                           border-l-aebnl-primary p-6 flex gap-5 mb-4 cursor-pointer
                           transition-all duration-200 hover:shadow-sm"
                onClick={() => setExpBeneficiary(p)}
              >
                <div className="w-14 h-14 rounded-[14px] bg-aebnl-accent-soft flex items-center
                                justify-center text-2xl shrink-0 text-aebnl-primary font-bold">
                  {name[0] ?? "?"}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-extrabold text-base text-aebnl-primary">{name}</div>
                      <div className="text-[13px] text-aebnl-text-muted mt-1">
                        {ageFromBirth(p.fecha_nacimiento)} años &middot; Folio {p.folio} &middot; Última visita: —
                      </div>
                      <div className="font-mono text-xs text-aebnl-primary-light bg-aebnl-bg
                                      px-2.5 py-1 rounded-md mt-1.5 inline-block font-semibold">
                        {p.curp}
                      </div>
                    </div>
                    <Badge status={status} />
                  </div>
                </div>
                <div className="flex flex-col gap-2 items-end">
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCredentialBeneficiary(p);
                    }}
                  >
                    <CreditCard size={14} /> Credencial
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpBeneficiary(p);
                    }}
                  >
                    <FileText size={14} /> Expediente
                  </button>
                </div>
              </div>
            );
          })
        : null}

      {credentialBeneficiary !== null && (
        <CredentialModal
          key={credentialBeneficiary.folio}
          beneficiary={credentialBeneficiary}
          onClose={() => setCredentialBeneficiary(null)}
        />
      )}
      {expBeneficiary !== null && (
        <ExpedienteModal
          beneficiary={expBeneficiary}
          onClose={() => setExpBeneficiary(null)}
        />
      )}
      {showBulkImport && (
        <BulkImportBeneficiariesModal
          onClose={() => setShowBulkImport(false)}
          onImported={() => {
            void load();
          }}
        />
      )}
    </>
  );
}
