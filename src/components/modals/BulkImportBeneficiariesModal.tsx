import { useMemo, useRef, useState } from "react";
import { Download, Loader2, Upload, XCircle } from "lucide-react";
import {
  downloadBeneficiaryImportErrorsCsv,
  importBeneficiariesCsv,
  type BeneficiaryBulkImportSummary,
} from "@api/patient";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";

interface BulkImportBeneficiariesModalProps {
  onClose: () => void;
  onImported: () => void;
}

const BULK_IMPORT_TEMPLATE_HEADERS = [
  "nombres",
  "apellido_paterno",
  "apellido_materno",
  "genero",
  "fecha_nacimiento",
  "ciudad_nacimiento",
  "id_estado_nacimiento",
  "fotografia_url",
  "curp",
  "calle_numero",
  "colonia",
  "ciudad",
  "id_estado_residencia",
  "codigo_postal",
  "tel_celular",
  "tel_casa",
  "tel_trabajo",
  "correo_electronico",
  "contacto_emergencia_nombre",
  "contacto_emergencia_tel",
  "tipo_cuota",
  "notas",
  "tipo_sangre",
  "usa_valvula",
  "hospital",
] as const;

function extractApiError(err: unknown): string {
  return getUserFriendlyErrorMessage(err, "No se pudo completar la carga masiva.");
}

export default function BulkImportBeneficiariesModal({
  onClose,
  onImported,
}: BulkImportBeneficiariesModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<BeneficiaryBulkImportSummary | null>(null);

  const hasRejectedRows = useMemo(() => (summary?.total_rechazados ?? 0) > 0, [summary]);

  const handleDownloadTemplate = () => {
    const headerLine = BULK_IMPORT_TEMPLATE_HEADERS.join(",");
    const emptyLine = BULK_IMPORT_TEMPLATE_HEADERS.map(() => "").join(",");
    const csv = `${headerLine}\n${emptyLine}\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plantilla_beneficiarios.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Selecciona un archivo CSV para comenzar.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setSummary(null);
    try {
      const result = await importBeneficiariesCsv(file);
      setSummary(result);
      if (result.total_insertados > 0) onImported();
    } catch (e) {
      setError(extractApiError(e));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadErrors = async () => {
    if (!summary?.reporte_errores_id) return;
    setDownloading(true);
    setError(null);
    try {
      const blob = await downloadBeneficiaryImportErrorsCsv(summary.reporte_errores_id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `errores_importacion_${summary.reporte_errores_id}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(extractApiError(e));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="modal-overlay p-5" onClick={onClose}>
      <div
        className="bg-aebnl-bg rounded-3xl w-full max-w-[760px] overflow-hidden flex flex-col"
        style={{ boxShadow: "0 10px 40px rgba(0,0,0,0.2)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-8 py-5 bg-white border-b border-aebnl-border flex justify-between items-start gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-aebnl-primary">Carga masiva de beneficiarios (CSV)</h2>
            <p className="text-[13px] text-aebnl-text-muted mt-1">
              El archivo debe estar en UTF-8 y seguir la plantilla de carga masiva.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bg-transparent border-none cursor-pointer text-aebnl-text-muted p-2 flex shrink-0"
            aria-label="Cerrar"
          >
            <XCircle size={24} />
          </button>
        </div>

        <div className="p-8 flex flex-col gap-5">
          {error && (
            <div className="text-sm text-aebnl-danger bg-white border border-aebnl-danger/30 rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          <div className="bg-white border border-aebnl-border rounded-2xl p-4">
            <label className="block text-xs font-extrabold text-aebnl-primary-light mb-2 uppercase">
              Archivo CSV
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="hidden"
              disabled={submitting}
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="btn-outline !px-5 !py-2.5 !rounded-[30px] !text-sm !font-bold"
                onClick={() => fileInputRef.current?.click()}
                disabled={submitting}
              >
                {file ? "Cambiar archivo" : "Seleccionar archivo"}
              </button>
              <span className="text-sm text-aebnl-text-muted">
                {file ? file.name : "Ningún archivo seleccionado"}
              </span>
            </div>
          </div>

          {summary && (
            <div className="bg-white border border-aebnl-border rounded-2xl p-5">
              <h3 className="text-sm font-extrabold text-aebnl-primary mb-3">Resultado de la carga</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Procesados</div>
                  <div className="text-xl font-extrabold text-aebnl-primary">{summary.total_procesados}</div>
                </div>
                <div className="rounded-xl bg-green-50 px-4 py-3">
                  <div className="text-xs text-green-700">Insertados</div>
                  <div className="text-xl font-extrabold text-green-700">{summary.total_insertados}</div>
                </div>
                <div className="rounded-xl bg-red-50 px-4 py-3">
                  <div className="text-xs text-red-700">Rechazados</div>
                  <div className="text-xl font-extrabold text-red-700">{summary.total_rechazados}</div>
                </div>
              </div>
              {hasRejectedRows ? (
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    className="btn-outline w-fit"
                    onClick={() => void handleDownloadErrors()}
                    disabled={downloading || !summary.reporte_errores_id}
                  >
                    {downloading ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
                    Descargar reporte de errores
                  </button>
                  <div className="max-h-[180px] overflow-y-auto border border-aebnl-border rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-aebnl-bg sticky top-0">
                        <tr>
                          <th className="px-3 py-2">Fila</th>
                          <th className="px-3 py-2">Campo</th>
                          <th className="px-3 py-2">Motivo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.errores.slice(0, 50).map((row, idx) => (
                          <tr key={`${row.fila}-${row.campo}-${idx}`} className="border-t border-aebnl-border">
                            <td className="px-3 py-2">{row.fila}</td>
                            <td className="px-3 py-2">{row.campo}</td>
                            <td className="px-3 py-2">{row.motivo}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-green-700 font-semibold">
                  No hubo rechazos. Todos los registros se importaron correctamente.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="px-8 py-5 bg-white border-t border-aebnl-border flex items-center justify-between gap-3">
          <button
            type="button"
            className="px-6 py-3 rounded-xl border border-aebnl-border bg-white font-bold cursor-pointer text-aebnl-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ fontFamily: "inherit" }}
            onClick={handleDownloadTemplate}
            disabled={submitting}
          >
            <Download size={16} /> Descargar plantilla
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 rounded-xl border border-aebnl-border bg-white font-bold cursor-pointer text-aebnl-text-muted"
              style={{ fontFamily: "inherit" }}
              disabled={submitting}
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => void handleUpload()}
              className="px-6 py-3 rounded-xl border-none bg-aebnl-primary font-bold cursor-pointer text-white flex items-center gap-2 disabled:opacity-60"
              style={{ fontFamily: "inherit" }}
              disabled={submitting || !file}
            >
              {submitting ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
              {submitting ? "Procesando..." : "Cargar archivo"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
