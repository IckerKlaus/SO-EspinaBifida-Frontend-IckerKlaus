import { useState, useRef, useEffect } from "react";
import { FileText, Upload, Download, Trash2, AlertCircle } from "lucide-react";
import {
  listDocuments,
  uploadDocument,
  deleteDocument,
  getDownloadUrl,
  type DocumentItem,
} from "@api/documents";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";

const DOCUMENT_TYPES = [
  { id: 1, label: "Acta de Nacimiento" },
  { id: 2, label: "Comprobante de Domicilio" },
  { id: 3, label: "Identificación Oficial" },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface DocumentManagerProps {
  folio: number;
}

export default function DocumentManager({ folio }: DocumentManagerProps) {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState(1);
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchDocs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listDocuments(folio);
      setDocuments(data);
    } catch (e) {
      setError(getUserFriendlyErrorMessage(e, "No se pudieron cargar los documentos."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, [folio]);

  const handleUpload = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setError("Solo se aceptan archivos PDF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("El archivo excede el límite de 5 MB.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      await uploadDocument(folio, selectedType, file);
      if (fileRef.current) fileRef.current.value = "";
      await fetchDocs();
    } catch (e) {
      setError(getUserFriendlyErrorMessage(e, "No se pudo subir el documento."));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id_documento !== id));
    } catch (e) {
      setError(getUserFriendlyErrorMessage(e, "No se pudo eliminar el documento."));
    }
  };

  return (
    <div className="bg-white p-6 rounded-[20px] border-2 border-aebnl-border">
      <h3 className="text-base font-extrabold text-aebnl-primary mb-4 flex items-center gap-2">
        <FileText size={18} /> Documentos del Expediente
      </h3>

      {/* Upload form */}
      <div className="flex gap-3 items-end mb-5 flex-wrap">
        <div>
          <label className="block text-xs font-bold text-aebnl-text-muted uppercase mb-1.5">
            Tipo de documento
          </label>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(Number(e.target.value))}
            className="py-2 px-3 rounded-xl border border-aebnl-border bg-white text-sm
                       font-semibold text-aebnl-primary outline-none"
            style={{ fontFamily: "inherit" }}
          >
            {DOCUMENT_TYPES.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-xs font-bold text-aebnl-text-muted uppercase mb-1.5">
            Archivo PDF (máx. 5 MB)
          </label>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="text-sm text-aebnl-text file:mr-3 file:py-2 file:px-4 file:rounded-xl
                       file:border file:border-aebnl-border file:bg-aebnl-bg file:text-sm
                       file:font-semibold file:text-aebnl-primary file:cursor-pointer"
          />
        </div>
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="btn-primary !py-2.5 !px-5 !text-sm disabled:opacity-50"
        >
          <Upload size={16} /> {uploading ? "Subiendo..." : "Subir"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-aebnl-danger mb-4 p-3
                        bg-aebnl-danger-bg rounded-xl">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Documents list */}
      {loading ? (
        <div className="text-center text-sm text-aebnl-text-muted py-6">Cargando documentos...</div>
      ) : documents.length === 0 ? (
        <div className="text-center text-sm text-aebnl-text-muted py-6">
          No hay documentos cargados en este expediente.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {documents.map((doc) => (
            <div
              key={doc.id_documento}
              className="flex items-center gap-3 p-3 border border-aebnl-border rounded-xl"
            >
              <div className="p-2 bg-aebnl-accent-soft rounded-lg text-aebnl-primary shrink-0">
                <FileText size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-aebnl-primary truncate">
                  {doc.nombre_original}
                </div>
                <div className="text-[11px] text-aebnl-text-muted">
                  {doc.tipo_descripcion} &middot; {formatFileSize(doc.tamano_bytes)} &middot;{" "}
                  {new Date(doc.fecha_carga).toLocaleDateString("es-MX")}
                </div>
              </div>
              <a
                href={getDownloadUrl(doc.id_documento)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline !py-1.5 !px-3 !text-[11px] no-underline"
              >
                <Download size={14} /> Descargar
              </a>
              <button
                onClick={() => handleDelete(doc.id_documento)}
                className="p-2 rounded-lg border border-aebnl-border bg-white cursor-pointer
                           text-aebnl-danger hover:bg-aebnl-danger-bg transition-colors"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
