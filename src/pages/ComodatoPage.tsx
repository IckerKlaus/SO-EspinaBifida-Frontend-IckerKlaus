import { useCallback, useEffect, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { FileSignature, Loader2, RefreshCw } from "lucide-react";
import {
  downloadBlob,
  fetchComodatoArticulos,
  fetchComodatoPrefill,
  postComodatoPdf,
  type ComodatoArticuloListItem,
  type ComodatoPrefillResponse,
} from "@api/comodato";
import { listBeneficiaries } from "@api/patient";
import SearchableSelect from "@components/SearchableSelect";
import { beneficiarioFullName } from "@lib/beneficiaryName";
import type { BeneficiaryListRow } from "@schemas/beneficiaryList";

function toDateInput(iso: string): string {
  return iso.length >= 10 ? iso.slice(0, 10) : iso;
}

export default function ComodatoPage() {
  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryListRow[]>([]);
  const [articles, setArticles] = useState<ComodatoArticuloListItem[]>([]);
  const [beneficiaryId, setBeneficiaryId] = useState<string>("");
  const [articleId, setArticleId] = useState<string>("");

  const [prefill, setPrefill] = useState<ComodatoPrefillResponse | null>(null);
  const [descripcionEquipoPdf, setDescripcionEquipoPdf] = useState("");
  const [cuota, setCuota] = useState("");
  const [notasEquipo, setNotasEquipo] = useState("");
  const [obsContrato, setObsContrato] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [lugarEmision, setLugarEmision] = useState("");

  const [listLoading, setListLoading] = useState(true);
  const [prefillLoading, setPrefillLoading] = useState(false);
  const [emitLoading, setEmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLists = useCallback(async () => {
    setListLoading(true);
    setError(null);
    try {
      const [bRows, arts] = await Promise.all([listBeneficiaries(), fetchComodatoArticulos()]);
      setBeneficiaries(bRows);
      setArticles(arts);
    } catch (e) {
      setBeneficiaries([]);
      setArticles([]);
      setError(getUserFriendlyErrorMessage(e, "No se pudieron cargar los catálogos."));
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  const loadPrefill = useCallback(async () => {
    const bid = Number(beneficiaryId);
    const aid = Number(articleId);
    if (!bid || !aid) {
      setPrefill(null);
      return;
    }
    setPrefillLoading(true);
    setError(null);
    try {
      const p = await fetchComodatoPrefill(bid, aid);
      setPrefill(p);
      setDescripcionEquipoPdf(p.equipo.descripcion);
      setCuota(String(p.cuota_sugerida));
      setFechaInicio(toDateInput(p.fecha_inicio_sugerida));
      setFechaFin(p.fecha_fin_estimada_sugerida ? toDateInput(p.fecha_fin_estimada_sugerida) : "");
      setNotasEquipo("");
      setObsContrato("");
      setLugarEmision("");
    } catch (e) {
      setPrefill(null);
      setError(getUserFriendlyErrorMessage(e, "No se pudo precargar el formulario."));
    } finally {
      setPrefillLoading(false);
    }
  }, [beneficiaryId, articleId]);

  useEffect(() => {
    void loadPrefill();
  }, [loadPrefill]);

  const handleEmit = async () => {
    const bid = Number(beneficiaryId);
    const aid = Number(articleId);
    if (!bid || !aid) {
      setError("Seleccione beneficiario y artículo.");
      return;
    }
    if (!descripcionEquipoPdf.trim()) {
      setError("La descripción del equipo para el PDF es obligatoria.");
      return;
    }
    if (!fechaInicio) {
      setError("Indique la fecha de inicio del comodato.");
      return;
    }
    if (!cuota.trim()) {
      setError("Indique la cuota de recuperación (MXN). Use 0 si no aplica.");
      return;
    }
    if (!lugarEmision.trim()) {
      setError("Indique lugar y fecha de emisión (texto que aparece en el contrato).");
      return;
    }
    if (!notasEquipo.trim()) {
      setError("Indique notas sobre el estado del equipo (aparecen en el PDF).");
      return;
    }
    setEmitLoading(true);
    setError(null);
    try {
      const { blob, filename } = await postComodatoPdf({
        folio: bid,
        id_articulo: aid,
        descripcion_equipo_pdf: descripcionEquipoPdf.trim(),
        cuota_recuperacion: cuota.trim(),
        notas_estado_equipo: notasEquipo.trim(),
        observaciones_contrato: obsContrato.trim() || null,
        fecha_inicio: fechaInicio,
        fecha_fin_estimada: fechaFin.trim() ? fechaFin.trim() : null,
        lugar_y_fecha_emision: lugarEmision.trim(),
      });
      downloadBlob(blob, filename);
    } catch (e) {
      setError(getUserFriendlyErrorMessage(e, "No se pudo generar el PDF."));
    } finally {
      setEmitLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="space-y-6">
        <div className="p-4 px-6 bg-white rounded-[20px] border-2 border-aebnl-border">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-aebnl-primary">Comodato de equipo médico</h2>
              <p className="text-[13px] text-aebnl-text-muted mt-0.5">
                Revise y edite los datos antes de emitir el contrato en PDF.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadLists()}
              disabled={listLoading}
              className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-white font-bold text-[13px]
                         cursor-pointer flex items-center gap-2 disabled:opacity-50"
            >
              {listLoading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
              Actualizar
            </button>
          </div>

          {error && (
            <div className="mb-4 text-sm text-aebnl-danger bg-aebnl-bg rounded-xl px-4 py-3">{error}</div>
          )}

          <h3 className="text-sm font-bold text-aebnl-primary mb-3">Selección de expediente y equipo</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-aebnl-text-muted mb-1.5">Beneficiario</label>
              <SearchableSelect<BeneficiaryListRow>
                items={beneficiaries}
                loading={listLoading}
                value={beneficiaryId === "" ? null : Number(beneficiaryId)}
                onChange={(v) => setBeneficiaryId(v == null ? "" : String(v))}
                getKey={(b) => b.folio}
                getLabel={(b) => `${beneficiarioFullName(b)} — Folio ${b.folio}`}
                getSublabel={(b) => `CURP ${b.curp}`}
                getSearchText={(b) => `${beneficiarioFullName(b)} ${b.curp} ${b.folio}`}
                placeholder="Busca por nombre, CURP o folio…"
                emptyText="Sin beneficiarios que coincidan."
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-aebnl-text-muted mb-1.5">Artículo (comodato)</label>
              <select
                className="w-full border border-aebnl-border rounded-lg px-3 py-2.5 text-sm bg-white"
                value={articleId}
                onChange={(e) => setArticleId(e.target.value)}
                disabled={listLoading}
              >
                <option value="">— Seleccione —</option>
                {articles.map((a) => (
                  <option key={a.id_articulo} value={String(a.id_articulo)}>
                    {a.clave_articulo} — {a.descripcion}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {!listLoading && articles.length === 0 && (
            <div className="mt-4 text-sm text-amber-900 bg-amber-50 border border-amber-100 rounded-lg px-4 py-3">
              No hay artículos disponibles para comodato. El listado solo incluye artículos del inventario marcados con
              el tipo de servicio «COMODATO DE EQUIPO MÉDICO». Si crees que debería haber artículos disponibles,
              contacta al administrador.
            </div>
          )}
          {prefillLoading && (
            <div className="mt-4 flex items-center gap-2 text-aebnl-text-muted text-sm">
              <Loader2 size={16} className="animate-spin" /> Cargando datos del expediente…
            </div>
          )}
        </div>

        {prefill && (
          <div className="p-4 px-6 bg-white rounded-[20px] border-2 border-aebnl-border">
            <h2 className="text-lg font-extrabold text-aebnl-primary mb-4">Vista previa del expediente (solo lectura)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-aebnl-text-muted text-xs font-bold">Nombre</span>
                <div>{prefill.beneficiario.nombres_completos}</div>
              </div>
              <div>
                <span className="text-aebnl-text-muted text-xs font-bold">CURP / Folio</span>
                <div>
                  {prefill.beneficiario.curp} · Folio {prefill.beneficiario.folio}
                </div>
              </div>
              <div className="md:col-span-2">
                <span className="text-aebnl-text-muted text-xs font-bold">Domicilio</span>
                <div>{prefill.beneficiario.domicilio}</div>
              </div>
              <div>
                <span className="text-aebnl-text-muted text-xs font-bold">Tipo de cuota</span>
                <div>{prefill.beneficiario.tipo_cuota}</div>
              </div>
              <div>
                <span className="text-aebnl-text-muted text-xs font-bold">Clave artículo</span>
                <div>{prefill.equipo.clave_articulo}</div>
              </div>
            </div>
          </div>
        )}

        {prefill && (
          <div className="p-4 px-6 bg-white rounded-[20px] border-2 border-aebnl-border">
            <h2 className="text-lg font-extrabold text-aebnl-primary mb-4">Revisión y edición antes de emitir</h2>
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-aebnl-text-muted mb-1.5">
                  Descripción del equipo (texto legal en el PDF) <span className="text-red-600">*</span>
                </label>
                <textarea
                  className="w-full border border-aebnl-border rounded-lg px-3 py-2 text-sm min-h-[88px] bg-white"
                  value={descripcionEquipoPdf}
                  onChange={(e) => setDescripcionEquipoPdf(e.target.value)}
                  maxLength={800}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-aebnl-text-muted mb-1.5">
                    Cuota de recuperación (MXN) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full border border-aebnl-border rounded-lg px-3 py-2.5 text-sm bg-white"
                    value={cuota}
                    onChange={(e) => setCuota(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-aebnl-text-muted mb-1.5">
                    Lugar y fecha de emisión <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full border border-aebnl-border rounded-lg px-3 py-2.5 text-sm bg-white"
                    value={lugarEmision}
                    onChange={(e) => setLugarEmision(e.target.value)}
                    placeholder="Ej. Monterrey, N.L., a 14 de abril de 2026"
                    maxLength={200}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-aebnl-text-muted mb-1.5">
                    Fecha de inicio <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    className="w-full border border-aebnl-border rounded-lg px-3 py-2.5 text-sm bg-white"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-aebnl-text-muted mb-1.5">Fecha fin estimada (opcional)</label>
                  <input
                    type="date"
                    className="w-full border border-aebnl-border rounded-lg px-3 py-2.5 text-sm bg-white"
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-aebnl-text-muted mb-1.5">
                  Notas sobre el estado del equipo (aparecen en el PDF) <span className="text-red-600">*</span>
                </label>
                <textarea
                  className="w-full border border-aebnl-border rounded-lg px-3 py-2 text-sm min-h-[72px] bg-white"
                  value={notasEquipo}
                  onChange={(e) => setNotasEquipo(e.target.value)}
                  maxLength={500}
                  placeholder="Rayones leves, funcionamiento comprobado en recepción, etc."
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-aebnl-text-muted mb-1.5">Observaciones adicionales del contrato</label>
                <textarea
                  className="w-full border border-aebnl-border rounded-lg px-3 py-2 text-sm min-h-[72px] bg-white"
                  value={obsContrato}
                  onChange={(e) => setObsContrato(e.target.value)}
                  maxLength={500}
                />
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  className="btn-primary !py-3 !px-6 flex items-center gap-2"
                  onClick={() => void handleEmit()}
                  disabled={emitLoading || prefillLoading}
                >
                  {emitLoading ? <Loader2 size={18} className="animate-spin" /> : <FileSignature size={18} />}
                  Generar y descargar PDF
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
