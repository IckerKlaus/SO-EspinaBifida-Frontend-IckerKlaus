import { useEffect, useMemo, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { FileText, Loader2, RefreshCw } from "lucide-react";
import StatsCard from "@components/StatsCard";
import { listBitacora } from "@api/bitacora";
import { listUsuarios } from "@api/usuarios";
import { BITACORA_MODULO_OPTIONS } from "@constants/bitacoraModulos";
import type { BitacoraRow } from "@schemas/bitacora";
import type { UsuarioListItem } from "@api/usuarios";

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

const TIPOS_ACCION = [
  { value: "", label: "Todos los tipos" },
  { value: "CREACION", label: "Creación" },
  { value: "MODIFICACION", label: "Modificación" },
  { value: "ELIMINACION", label: "Eliminación" },
  { value: "CONSULTA", label: "Consulta" },
];

export default function AuditPage() {
  const [fechaDesde, setFechaDesde] = useState(() => isoDate(addDays(new Date(), -7)));
  const [fechaHasta, setFechaHasta] = useState(() => isoDate(new Date()));
  const [modulo, setModulo] = useState("");
  const [tipoAccion, setTipoAccion] = useState("");
  const [idUsuario, setIdUsuario] = useState<number | "">("");
  const [usuarios, setUsuarios] = useState<UsuarioListItem[]>([]);
  const [items, setItems] = useState<BitacoraRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const u = await listUsuarios();
        setUsuarios(u);
      } catch {
        setUsuarios([]);
      }
    })();
  }, []);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listBitacora({
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
        modulo: modulo || undefined,
        tipo_accion: tipoAccion || undefined,
        id_usuario: idUsuario === "" ? undefined : Number(idUsuario),
        limit: 200,
        offset: 0,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setItems([]);
      setTotal(0);
      setError(getUserFriendlyErrorMessage(e, "No se pudo cargar la bitácora."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [fechaDesde, fechaHasta, modulo, tipoAccion, idUsuario]);

  const hoy = useMemo(() => {
    const t = isoDate(new Date());
    return items.filter((x) => x.fecha_hora?.slice(0, 10) === t).length;
  }, [items]);

  const usuarioLabel = (r: BitacoraRow) => {
    if (r.usuario_correo) {
      return r.usuario_correo;
    }
    return r.id_usuario != null ? `#${r.id_usuario}` : "—";
  };

  return (
    <div className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <StatsCard label="Registros (página)" value={items.length} accentColor="border-l-aebnl-primary" />
        <StatsCard label="Total (filtro)" value={total} accentColor="border-l-aebnl-primary-light" />
        <StatsCard label="Hoy (muestra)" value={hoy} accentColor="border-l-aebnl-warning" />
      </div>

      <div className="card mb-4">
        <div className="card-header">
          <span className="card-title">Filtros</span>
          <button
            type="button"
            className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-white font-bold text-[13px]
                       cursor-pointer flex items-center gap-2 disabled:opacity-50 shrink-0"
            onClick={load}
            disabled={loading}
          >
            {loading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
            Actualizar
          </button>
        </div>
        <div className="p-4 flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Desde</label>
            <input
              type="date"
              className="border-2 border-aebnl-border rounded-xl px-3 py-2 text-[13px]"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Hasta</label>
            <input
              type="date"
              className="border-2 border-aebnl-border rounded-xl px-3 py-2 text-[13px]"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Módulo</label>
            <select
              className="border-2 border-aebnl-border rounded-xl px-3 py-2 text-[13px] min-w-[200px]"
              value={modulo}
              onChange={(e) => setModulo(e.target.value)}
            >
              {BITACORA_MODULO_OPTIONS.map((o) => (
                <option key={o.value || "all-modulos"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Tipo de acción</label>
            <select
              className="border-2 border-aebnl-border rounded-xl px-3 py-2 text-[13px] min-w-[160px]"
              value={tipoAccion}
              onChange={(e) => setTipoAccion(e.target.value)}
            >
              {TIPOS_ACCION.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Usuario</label>
            <select
              className="border-2 border-aebnl-border rounded-xl px-3 py-2 text-[13px] min-w-[200px]"
              value={idUsuario === "" ? "" : String(idUsuario)}
              onChange={(e) => setIdUsuario(e.target.value === "" ? "" : Number(e.target.value))}
            >
              <option value="">Todos</option>
              {usuarios.map((u) => (
                <option key={u.id_usuario} value={u.id_usuario}>
                  {u.nombre_completo} ({u.correo})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title flex items-center gap-2">
            <FileText size={18} /> Bitácora
          </span>
          <span className="text-[13px] text-aebnl-text-muted">{total} registros (total filtrado)</span>
        </div>
        {error && <div className="px-6 pt-4 text-sm text-aebnl-danger">{error}</div>}
        {loading ? (
          <div className="p-8 flex justify-center text-aebnl-text-muted">
            <Loader2 className="animate-spin" size={28} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="table-header">#</th>
                  <th className="table-header">Fecha / Hora</th>
                  <th className="table-header">Usuario</th>
                  <th className="table-header">Acción</th>
                  <th className="table-header">Módulo</th>
                  <th className="table-header">Detalle</th>
                  <th className="table-header">Tabla</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="table-cell text-center text-aebnl-text-muted">
                      Sin registros en el rango seleccionado.
                    </td>
                  </tr>
                ) : (
                  items.map((r) => (
                    <tr key={r.id_bitacora}>
                      <td className="table-cell font-mono text-[12px]">{r.id_bitacora}</td>
                      <td className="table-cell whitespace-nowrap text-[12px] font-mono">
                        {r.fecha_hora?.replace("T", " ").slice(0, 19) ?? "—"}
                      </td>
                      <td className="table-cell text-[12px] max-w-[220px] truncate" title={usuarioLabel(r)}>
                        {usuarioLabel(r)}
                      </td>
                      <td className="table-cell text-[12px]">{r.tipo_accion}</td>
                      <td className="table-cell text-[12px]">{r.modulo}</td>
                      <td className="table-cell text-[12px] max-w-[280px] truncate" title={r.descripcion ?? ""}>
                        {r.descripcion ?? "—"}
                      </td>
                      <td className="table-cell text-[12px] font-mono">
                        {r.tabla_afectada ?? "—"} {r.id_registro != null ? `#${r.id_registro}` : ""}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
