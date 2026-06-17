import { useEffect, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { Loader2, Save } from "lucide-react";
import { getDisponibilidad, listEspecialistas, putDisponibilidad } from "@api/specialists";
import SearchableSelect from "@components/SearchableSelect";
import type { DisponibilidadVentanaInput, EspecialistaListItem } from "@schemas/specialists";

const DIAS = [
  { v: 0, label: "Lunes" },
  { v: 1, label: "Martes" },
  { v: 2, label: "Miércoles" },
  { v: 3, label: "Jueves" },
  { v: 4, label: "Viernes" },
];

function timeToHHMM(t: string): string {
  if (t.length >= 5 && t[2] === ":") return t.slice(0, 5);
  return t.slice(0, 8);
}

const HHMM_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;

/** Minutos desde medianoche; null si el formato no es HH:MM (24 h). */
function parseHHMM(s: string): number | null {
  const m = s.trim().match(HHMM_RE);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function diaLabel(v: number): string {
  return DIAS.find((d) => d.v === v)?.label ?? "ese día";
}

/** null si todo válido; mensaje de error si formato, rango o solapes. */
function validateVentanas(rows: DisponibilidadVentanaInput[]): string | null {
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const start = parseHHMM(r.hora_inicio);
    const end = parseHHMM(r.hora_fin);
    if (start === null || end === null) {
      return `Fila ${i + 1}: use horas en formato HH:MM (24 h).`;
    }
    if (start >= end) {
      return `Fila ${i + 1}: la hora de inicio debe ser anterior a la de fin.`;
    }
  }
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (rows[i].dia_semana !== rows[j].dia_semana) continue;
      const si = parseHHMM(rows[i].hora_inicio)!;
      const ei = parseHHMM(rows[i].hora_fin)!;
      const sj = parseHHMM(rows[j].hora_inicio)!;
      const ej = parseHHMM(rows[j].hora_fin)!;
      if (si < ej && sj < ei) {
        const dia = diaLabel(rows[i].dia_semana);
        return `Hay ventanas solapadas el ${dia}: ${rows[i].hora_inicio}–${rows[i].hora_fin} y ${rows[j].hora_inicio}–${rows[j].hora_fin}.`;
      }
    }
  }
  return null;
}

/** Orden: día de la semana (lun→vie), luego inicio, luego fin. */
function sortVentanas(rows: DisponibilidadVentanaInput[]): DisponibilidadVentanaInput[] {
  return [...rows].sort((a, b) => {
    if (a.dia_semana !== b.dia_semana) return a.dia_semana - b.dia_semana;
    const ma = parseHHMM(a.hora_inicio);
    const mb = parseHHMM(b.hora_inicio);
    if (ma !== null && mb !== null && ma !== mb) return ma - mb;
    if (ma === null && mb !== null) return 1;
    if (ma !== null && mb === null) return -1;
    const ea = parseHHMM(a.hora_fin);
    const eb = parseHHMM(b.hora_fin);
    if (ea !== null && eb !== null && ea !== eb) return ea - eb;
    return 0;
  });
}

export default function DisponibilidadTab() {
  const [especialistas, setEspecialistas] = useState<EspecialistaListItem[]>([]);
  const [idSel, setIdSel] = useState<number | "">("");
  const [rows, setRows] = useState<DisponibilidadVentanaInput[]>([]);
  const [loadingEsp, setLoadingEsp] = useState(true);
  const [loadingDisp, setLoadingDisp] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        setLoadingEsp(true);
        setError(null);
        const list = await listEspecialistas(true);
        if (c) return;
        setEspecialistas(list);
        if (list.length) {
          setIdSel((prev) => (prev === "" ? list[0].id_especialista : prev));
        }
      } catch (e) {
        if (!c) setError(getUserFriendlyErrorMessage(e, "No se pudieron cargar los especialistas."));
      } finally {
        if (!c) setLoadingEsp(false);
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  useEffect(() => {
    if (idSel === "") return;
    let c = false;
    (async () => {
      try {
        setLoadingDisp(true);
        setError(null);
        const v = await getDisponibilidad(Number(idSel));
        if (c) return;
        setRows(
          sortVentanas(
            v.map((r) => ({
              dia_semana: r.dia_semana,
              hora_inicio: timeToHHMM(r.hora_inicio),
              hora_fin: timeToHHMM(r.hora_fin),
            })),
          ),
        );
      } catch (e) {
        if (!c) setError(getUserFriendlyErrorMessage(e, "No se pudo cargar la disponibilidad."));
      } finally {
        if (!c) setLoadingDisp(false);
      }
    })();
    return () => {
      c = true;
    };
  }, [idSel]);

  function addRow() {
    setRows([...rows, { dia_semana: 0, hora_inicio: "09:00", hora_fin: "13:00" }]);
  }

  function updateRow(i: number, patch: Partial<DisponibilidadVentanaInput>) {
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  function removeRow(i: number) {
    setRows(rows.filter((_, j) => j !== i));
  }

  async function save() {
    if (idSel === "") return;
    setOkMsg(null);
    const validationErr = validateVentanas(rows);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    const ordered = sortVentanas(rows);
    setSaving(true);
    setError(null);
    try {
      await putDisponibilidad(Number(idSel), ordered);
      setRows(ordered);
      setOkMsg("Disponibilidad guardada.");
    } catch (e) {
      setError(getUserFriendlyErrorMessage(e, "No se pudo guardar la disponibilidad."));
    } finally {
      setSaving(false);
    }
  }

  if (loadingEsp && especialistas.length === 0) {
    return (
      <div className="flex items-center gap-2 text-aebnl-text-muted py-8">
        <Loader2 className="animate-spin" size={20} /> Cargando…
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header flex flex-wrap gap-4 justify-between items-center">
        <span className="card-title">Disponibilidad recurrente</span>
        <div className="flex flex-wrap gap-2 items-center">
          <label className="text-[13px] text-aebnl-text-muted font-bold">Especialista</label>
          <SearchableSelect<EspecialistaListItem>
            className="min-w-[220px] text-[13px]"
            items={especialistas}
            value={idSel === "" ? null : idSel}
            onChange={(v) => setIdSel(v == null ? "" : Number(v))}
            getKey={(s) => s.id_especialista}
            getLabel={(s) => s.nombre}
            getSublabel={(s) => s.especialidad ?? null}
            getSearchText={(s) => `${s.nombre} ${s.especialidad ?? ""}`}
            placeholder="Busca un especialista…"
            emptyText="Sin especialistas."
          />
          <button type="button" className="btn-outline !py-2" onClick={addRow}>
            + Ventana
          </button>
          <button
            type="button"
            className="btn-primary !py-2 flex items-center gap-1"
            onClick={save}
            disabled={saving || idSel === "" || rows.length === 0}
          >
            {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
            Guardar
          </button>
        </div>
      </div>
      <div className="p-6">
        {loadingDisp && (
          <div className="flex items-center gap-2 text-aebnl-text-muted mb-4 text-sm">
            <Loader2 className="animate-spin" size={16} /> Cargando ventanas…
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 text-aebnl-danger text-sm">{error}</div>
        )}
        {okMsg && (
          <div className="mb-4 p-3 rounded-xl bg-green-50 text-green-800 text-sm">{okMsg}</div>
        )}
        {rows.length === 0 && !loadingDisp ? (
          <div className="text-sm text-aebnl-text-muted py-4">No hay ventanas. Agregue al menos una.</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-aebnl-border">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-aebnl-bg text-aebnl-text-muted font-bold uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-2">Día</th>
                  <th className="px-3 py-2">Desde (HH:MM)</th>
                  <th className="px-3 py-2">Hasta (HH:MM)</th>
                  <th className="px-3 py-2 w-[80px]" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-aebnl-border">
                    <td className="px-3 py-2">
                      <select
                        className="w-full border border-aebnl-border rounded-lg px-2 py-1"
                        value={r.dia_semana}
                        onChange={(e) => updateRow(i, { dia_semana: Number(e.target.value) })}
                      >
                        {DIAS.map((d) => (
                          <option key={d.v} value={d.v}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="w-full border border-aebnl-border rounded-lg px-2 py-1 font-mono"
                        value={r.hora_inicio}
                        onChange={(e) => updateRow(i, { hora_inicio: e.target.value })}
                        placeholder="09:00"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="w-full border border-aebnl-border rounded-lg px-2 py-1 font-mono"
                        value={r.hora_fin}
                        onChange={(e) => updateRow(i, { hora_fin: e.target.value })}
                        placeholder="17:00"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <button type="button" className="text-aebnl-danger text-xs font-bold" onClick={() => removeRow(i)}>
                        Quitar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
