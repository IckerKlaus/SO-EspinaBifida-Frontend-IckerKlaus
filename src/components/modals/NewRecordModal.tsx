import { useCallback, useEffect, useMemo, useState } from "react";
import {
  stockInsuficiente,
  tipoServicioDescuentaInventario,
} from "@lib/inventoryStock";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { CheckCircle, Loader2, XCircle } from "lucide-react";
import { createProvidedService, fetchArticulosPorTipo } from "@api/providedServices";
import { listBeneficiaries } from "@api/patient";
import SearchableSelect from "@components/SearchableSelect";
import { beneficiarioFullName as fullName } from "@lib/beneficiaryName";
import type { BeneficiaryListRow } from "@schemas/beneficiaryList";
import {
  TIPO_SERVICIO,
  TIPO_SERVICIO_HINT,
  TIPO_SERVICIO_LABEL,
  type ProvidedServiceArticle,
  type TipoServicio,
} from "@schemas/providedServices";

function todayDateInput(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function unitPriceFromArticle(art: ProvidedServiceArticle, tipoCuota: string): number {
  const cuota = tipoCuota.trim().toUpperCase();
  const raw = cuota === "B" ? art.cuota_recuperacion_b : art.cuota_recuperacion_a;
  const n = Number.parseFloat(String(raw).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

interface NewRecordModalProps {
  onClose: () => void;
}

export default function NewRecordModal({ onClose }: NewRecordModalProps) {
  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryListRow[]>([]);
  const [beneficiaryId, setBeneficiaryId] = useState<string>("");
  const [tipoServicio, setTipoServicio] = useState<TipoServicio>("CONSULTA");
  const [fechaServicio, setFechaServicio] = useState(todayDateInput);
  const [articulos, setArticulos] = useState<ProvidedServiceArticle[]>([]);
  const [idArticulo, setIdArticulo] = useState<string>("");
  const [cantidad, setCantidad] = useState<string>("1");
  const [observaciones, setObservaciones] = useState("");

  const [listLoading, setListLoading] = useState(true);
  const [articulosLoading, setArticulosLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadBeneficiaries = useCallback(async () => {
    setListLoading(true);
    setError(null);
    try {
      setBeneficiaries(await listBeneficiaries());
    } catch (e) {
      setBeneficiaries([]);
      setError(getUserFriendlyErrorMessage(e, "No se pudo cargar el listado de beneficiarios."));
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBeneficiaries();
  }, [loadBeneficiaries]);

  const loadArticulos = useCallback(async (tipo: TipoServicio) => {
    setArticulosLoading(true);
    setIdArticulo("");
    setError(null);
    try {
      const rows = await fetchArticulosPorTipo(tipo);
      setArticulos(rows);
    } catch (e) {
      setArticulos([]);
      setError(getUserFriendlyErrorMessage(e, "No se pudieron cargar los artículos."));
    } finally {
      setArticulosLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadArticulos(tipoServicio);
  }, [tipoServicio, loadArticulos]);

  const selectedBeneficiary = useMemo(
    () => beneficiaries.find((b) => String(b.folio) === beneficiaryId) ?? null,
    [beneficiaries, beneficiaryId],
  );

  const selectedArticle = useMemo(
    () => articulos.find((a) => String(a.id_articulo) === idArticulo) ?? null,
    [articulos, idArticulo],
  );

  const qtyNum = Math.max(1, Math.floor(Number.parseInt(cantidad, 10) || 1));
  const descuentaInventario = tipoServicioDescuentaInventario(tipoServicio);
  const stockError =
    descuentaInventario && selectedArticle
      ? stockInsuficiente(selectedArticle.cantidad_inventario, qtyNum)
      : null;
  const unitPreview =
    selectedBeneficiary && selectedArticle
      ? unitPriceFromArticle(selectedArticle, selectedBeneficiary.tipo_cuota)
      : null;
  const subtotalPreview = unitPreview != null ? unitPreview * qtyNum : null;

  const handleSubmit = async () => {
    setError(null);
    const bid = Number(beneficiaryId);
    if (!bid) {
      setError("Seleccione un beneficiario registrado.");
      return;
    }
    const aid = Number(idArticulo);
    if (!aid) {
      setError("Seleccione el artículo o servicio del catálogo.");
      return;
    }
    if (!fechaServicio) {
      setError("Indique la fecha del servicio.");
      return;
    }
    const b = beneficiaries.find((x) => x.folio === bid);
    if (!b?.curp?.trim()) {
      setError("El beneficiario no tiene CURP válido para el registro.");
      return;
    }
    if (descuentaInventario && selectedArticle) {
      const insuficiente = stockInsuficiente(
        selectedArticle.cantidad_inventario,
        qtyNum,
      );
      if (insuficiente) {
        setError(insuficiente);
        return;
      }
    }

    setSubmitLoading(true);
    try {
      await createProvidedService({
        fecha_servicio: fechaServicio,
        tipo_servicio: tipoServicio,
        id_articulo: aid,
        cantidad: qtyNum,
        curp: b.curp.trim().toUpperCase(),
        observaciones: observaciones.trim() || null,
      });
      onClose();
    } catch (e) {
      setError(getUserFriendlyErrorMessage(e, "No se pudo guardar el servicio."));
      setSubmitLoading(false);
    }
  };

  return (
    <div className="modal-overlay p-5" onClick={onClose}>
      <div
        className="bg-aebnl-bg rounded-3xl w-full max-w-[640px] overflow-hidden flex flex-col"
        style={{ boxShadow: "0 10px 40px rgba(0,0,0,0.2)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-8 py-5 bg-white border-b border-aebnl-border flex justify-between items-center">
          <div>
            <h2 className="text-xl font-extrabold text-aebnl-primary">Registrar servicio otorgado</h2>
            <p className="text-[13px] text-aebnl-text-muted mt-1">
              Fecha, tipo de servicio, beneficiario (CURP), artículo del catálogo, cantidad y cuota A/B. El importe
              total lo calcula el sistema al guardar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bg-transparent border-none cursor-pointer text-aebnl-text-muted p-2 flex shrink-0"
          >
            <XCircle size={24} />
          </button>
        </div>

        <div className="p-8 flex flex-col gap-5 overflow-y-auto max-h-[70vh]">
          {listLoading && (
            <div className="flex items-center gap-2 text-sm text-aebnl-text-muted">
              <Loader2 className="animate-spin" size={18} /> Cargando beneficiarios…
            </div>
          )}

          {error && (
            <div className="text-sm text-aebnl-danger bg-white border border-aebnl-danger/30 rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-aebnl-primary-light mb-2 uppercase">
                Tipo de servicio
              </label>
              <select
                className="input text-sm"
                value={tipoServicio}
                onChange={(e) => setTipoServicio(e.target.value as TipoServicio)}
                disabled={submitLoading}
              >
                {TIPO_SERVICIO.map((t) => (
                  <option key={t} value={t}>
                    {TIPO_SERVICIO_LABEL[t]}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-aebnl-text-muted leading-snug">
                {TIPO_SERVICIO_HINT[tipoServicio]}
              </p>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-aebnl-primary-light mb-2 uppercase">
                Fecha del servicio
              </label>
              <input
                type="date"
                className="input text-sm"
                value={fechaServicio}
                onChange={(e) => setFechaServicio(e.target.value)}
                disabled={submitLoading}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-aebnl-primary-light mb-2 uppercase">
              Beneficiario
            </label>
            <SearchableSelect<BeneficiaryListRow>
              items={beneficiaries}
              loading={listLoading}
              disabled={submitLoading}
              value={beneficiaryId === "" ? null : Number(beneficiaryId)}
              onChange={(v) => setBeneficiaryId(v == null ? "" : String(v))}
              getKey={(b) => b.folio}
              getLabel={(b) => `${fullName(b)} — Folio ${b.folio}`}
              getSublabel={(b) => `CURP ${b.curp} · Cuota ${b.tipo_cuota}`}
              getSearchText={(b) => `${fullName(b)} ${b.curp} ${b.folio}`}
              placeholder="Busca por nombre, CURP o folio…"
              emptyText="Sin beneficiarios que coincidan."
            />
            {selectedBeneficiary && (
              <p className="text-[12px] text-aebnl-text-muted mt-1.5">
                Cuota de recuperación aplicada: <strong>{selectedBeneficiary.tipo_cuota}</strong> (el costo unitario
                en servidor se determina según esta cuota).
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-extrabold text-aebnl-primary-light mb-2 uppercase">
              Artículo / concepto
            </label>
            {articulosLoading ? (
              <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-2">
                <Loader2 className="animate-spin" size={18} /> Cargando catálogo…
              </div>
            ) : (
              <select
                className="input text-sm"
                value={idArticulo}
                onChange={(e) => setIdArticulo(e.target.value)}
                disabled={submitLoading || articulos.length === 0}
              >
                <option value="">
                  {articulos.length === 0 ? "Sin artículos para este tipo" : "Seleccione artículo…"}
                </option>
                {articulos.map((a) => (
                  <option key={a.id_articulo} value={a.id_articulo}>
                    {a.clave_articulo} — {a.descripcion} (existencias: {a.cantidad_inventario})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-aebnl-primary-light mb-2 uppercase">
                Cantidad
              </label>
              <input
                type="number"
                min={1}
                max={
                  descuentaInventario && selectedArticle
                    ? selectedArticle.cantidad_inventario
                    : undefined
                }
                step={1}
                className="input text-sm"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                disabled={submitLoading}
              />
            </div>
            <div className="flex flex-col justify-end">
              <div className="text-[12px] text-aebnl-text-muted bg-white border border-aebnl-border rounded-xl px-4 py-3">
                <div className="font-bold text-aebnl-primary mb-1">Vista previa (referencia)</div>
                {descuentaInventario && selectedArticle && (
                  <div className="mb-2">
                    Existencias actuales:{" "}
                    <strong>{selectedArticle.cantidad_inventario}</strong>
                  </div>
                )}
                {unitPreview != null && subtotalPreview != null ? (
                  <>
                    <div>
                      Costo unitario (cuota {selectedBeneficiary?.tipo_cuota ?? "—"}):{" "}
                      <strong>{unitPreview.toFixed(2)}</strong>
                    </div>
                    <div>
                      Importe estimado: <strong>{subtotalPreview.toFixed(2)}</strong>
                    </div>
                  </>
                ) : (
                  <span>Seleccione beneficiario y artículo para ver montos.</span>
                )}
                {stockError && (
                  <div className="text-aebnl-danger mt-2">{stockError}</div>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-aebnl-primary-light mb-2 uppercase">
              Observaciones (opcional)
            </label>
            <textarea
              placeholder="Notas adicionales sobre el servicio…"
              rows={3}
              className="input text-sm resize-y"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              disabled={submitLoading}
            />
          </div>
        </div>

        <div className="px-8 py-5 bg-white border-t border-aebnl-border flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 rounded-xl border border-aebnl-border bg-white font-bold
                       cursor-pointer text-aebnl-text-muted"
            style={{ fontFamily: "inherit" }}
            disabled={submitLoading}
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            className="px-6 py-3 rounded-xl border-none bg-aebnl-primary font-bold
                       cursor-pointer text-white flex items-center gap-2 disabled:opacity-60"
            style={{ fontFamily: "inherit" }}
            disabled={submitLoading || listLoading || stockError != null}
          >
            {submitLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
            Guardar servicio
          </button>
        </div>
      </div>
    </div>
  );
}
