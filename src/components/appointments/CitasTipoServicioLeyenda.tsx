import { useMemo } from "react";
import TipoServicioColorLabel from "@components/appointments/TipoServicioColorLabel";
import type { TipoServicioCatalogItem } from "@schemas/catalog";

type Props = {
  tipos: TipoServicioCatalogItem[];
};

export default function CitasTipoServicioLeyenda({ tipos }: Props) {
  const tipoConsulta = useMemo(
    () => tipos.find((t) => t.descripcion.trim().toUpperCase() === "CONSULTA") ?? null,
    [tipos],
  );

  return (
    <div className="card mb-6">
      <div className="px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-[11px] font-bold uppercase text-aebnl-text-muted">
          Tipo de servicio agendado
        </span>
        {tipoConsulta ? (
          <>
            <TipoServicioColorLabel
              idTipoServicio={tipoConsulta.id_tipo_servicio}
              label={tipoConsulta.descripcion}
            />
            <span className="text-[12px] text-aebnl-text-muted">
              Las citas en esta agenda se registran como consulta.
            </span>
          </>
        ) : (
          <span className="text-[12px] text-aebnl-warning">
            No se encontró el tipo «CONSULTA» en el catálogo.
          </span>
        )}
      </div>
    </div>
  );
}
