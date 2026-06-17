import { useCallback, useEffect, useMemo, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { CreditCard, Loader2, RefreshCw, Trash2, XCircle } from "lucide-react";
import StatsCard from "@components/StatsCard";
import Badge from "@components/Badge";
import {
  deleteMembership,
  listMemberships,
  renewMembership,
} from "@api/membership";
import type { MembershipListRow } from "@schemas/membership";
import {
  formatMembershipDate,
  membershipRowStatus,
} from "@pages/Memberships/membershipsUtils";

const filters = ["Todos", "Activa", "Por vencer", "Inactiva"] as const;

export default function MembershipsPage() {
  const [filter, setFilter] = useState("Todos");
  const [memberships, setMemberships] = useState<MembershipListRow[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [renewingId, setRenewingId] = useState<number | null>(null);
  const [pendingRenewRow, setPendingRenewRow] = useState<MembershipListRow | null>(null);
  const [renewError, setRenewError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [pendingDeleteRow, setPendingDeleteRow] = useState<MembershipListRow | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadMemberships = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      setMemberships(await listMemberships());
    } catch (e) {
      setMemberships([]);
      setListError(getUserFriendlyErrorMessage(e, "No se pudo cargar las membresías."));
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMemberships();
  }, [loadMemberships]);

  const statusCounts = useMemo(() => {
    let activa = 0;
    let porVencer = 0;
    let inactiva = 0;
    for (const row of memberships) {
      const s = membershipRowStatus(row);
      if (s === "Activa") activa++;
      else if (s === "Por vencer") porVencer++;
      else inactiva++;
    }
    return { activa, porVencer, inactiva };
  }, [memberships]);

  const filteredMemberships = useMemo(() => {
    if (filter === "Todos") return memberships;
    return memberships.filter((row) => membershipRowStatus(row) === filter);
  }, [memberships, filter]);

  const closeRenewModal = () => {
    if (renewingId !== null) return;
    setPendingRenewRow(null);
    setRenewError(null);
  };

  const confirmRenewMembership = async () => {
    if (!pendingRenewRow) return;
    setRenewError(null);
    setRenewingId(pendingRenewRow.id_membresia);
    try {
      await renewMembership(pendingRenewRow.id_membresia);
      setPendingRenewRow(null);
      await loadMemberships();
    } catch (e) {
      setRenewError(getUserFriendlyErrorMessage(e, "No se pudo renovar la membresía."));
    } finally {
      setRenewingId(null);
    }
  };

  const closeDeleteModal = () => {
    if (deletingId !== null) return;
    setPendingDeleteRow(null);
    setDeleteError(null);
  };

  const confirmDeleteMembership = async () => {
    if (!pendingDeleteRow) return;
    setDeleteError(null);
    setDeletingId(pendingDeleteRow.id_membresia);
    try {
      await deleteMembership(pendingDeleteRow.id_membresia);
      setPendingDeleteRow(null);
      await loadMemberships();
    } catch (e) {
      setDeleteError(
        getUserFriendlyErrorMessage(e, "No se pudo eliminar la membresía."),
      );
    } finally {
      setDeletingId(null);
    }
  };



  return (
    <div className="w-full">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatsCard
          label="Membresías Activas"
          value={statusCounts.activa}
          accentColor="border-l-aebnl-success"
        />
        <StatsCard
          label="Por Vencer (30 días)"
          value={statusCounts.porVencer}
          accentColor="border-l-aebnl-warning"
        />
        <StatsCard
          label="Inactivas"
          value={statusCounts.inactiva}
          accentColor="border-l-aebnl-danger"
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2.5 mb-5">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            className={`btn-filter ${filter === f ? "active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-header">
          <span className="card-title flex items-center gap-2">
            <CreditCard size={18} />
            Membresías —{" "}
            {filter === "Todos"
              ? `${memberships.length} registro${memberships.length !== 1 ? "s" : ""}`
              : `${filteredMemberships.length} de ${memberships.length}`}
          </span>
        </div>
        {listError ? (
          <div className="px-6 py-4 text-center text-red-800">
            <p className="font-semibold">{listError}</p>
            <button type="button" className="btn-outline mt-4" onClick={() => void loadMemberships()}>
              Reintentar
            </button>
          </div>
        ) : null}
        {!listError ? (
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="table-header">Folio</th>
                <th className="table-header">Beneficiario</th>
                <th className="table-header">Inicio</th>
                <th className="table-header">Vencimiento</th>
                <th className="table-header">Estatus</th>
                <th className="table-header w-[1%]">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {listLoading ? (
                <tr>
                  <td colSpan={6} className="table-cell text-center text-aebnl-text-muted py-10">
                    Cargando membresías…
                  </td>
                </tr>
              ) : filteredMemberships.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-cell text-center text-aebnl-text-muted py-10">
                    {memberships.length === 0
                      ? "Sin membresías registradas."
                      : "Ninguna membresía coincide con el filtro."}
                  </td>
                </tr>
              ) : (
                filteredMemberships.map((row) => {
                  const status = membershipRowStatus(row);
                  return (
                    <tr key={row.id_membresia}>
                      <td className="table-cell font-mono text-sm">{row.folio}</td>
                      <td className="table-cell font-semibold text-aebnl-primary">
                        {row.beneficiario_nombre}
                      </td>
                      <td className="table-cell">{formatMembershipDate(row.fecha_inicio)}</td>
                      <td className="table-cell">{formatMembershipDate(row.fecha_vencimiento)}</td>
                      <td className="table-cell">
                        <Badge status={status} />
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            className="btn-outline p-2! min-w-0! text-aebnl-primary hover:bg-blue-50"
                            title="Renovar membresía"
                            aria-label="Renovar membresía"
                            disabled={deletingId === row.id_membresia || renewingId === row.id_membresia}
                            onClick={() => {
                              setRenewError(null);
                              setPendingRenewRow(row);
                            }}
                          >
                            {renewingId === row.id_membresia ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <RefreshCw size={16} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn-outline p-2! min-w-0! border-aebnl-danger text-aebnl-danger hover:bg-red-50"
                            title="Eliminar membresía"
                            aria-label="Eliminar membresía"
                            disabled={deletingId === row.id_membresia}
                            onClick={() => {
                              setDeleteError(null);
                              setPendingDeleteRow(row);
                            }}
                          >
                            {deletingId === row.id_membresia ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        ) : null}
      </div>

      {pendingRenewRow ? (
        <div
          className="modal-overlay p-3 sm:p-4 overflow-y-auto"
          onClick={() => {
            if (renewingId === null) closeRenewModal();
          }}
          role="presentation"
        >
          <div
            className="relative mx-auto my-auto w-full max-w-[420px] rounded-[26px] bg-white shadow-[0_10px_40px_rgba(0,0,0,0.2)] border-2 border-aebnl-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="renew-membership-title"
          >
            <div className="px-6 py-4 border-b border-aebnl-border flex items-center justify-between bg-white">
              <h2
                id="renew-membership-title"
                className="text-base font-bold text-aebnl-primary"
              >
                Renovar membresía
              </h2>
              <button
                type="button"
                onClick={closeRenewModal}
                disabled={renewingId !== null}
                className="bg-transparent border-none cursor-pointer text-aebnl-text-muted p-1 rounded-full hover:bg-aebnl-bg disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Cerrar"
              >
                <XCircle size={28} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-aebnl-text leading-relaxed">
                ¿Renovar la membresía del folio{" "}
                <span className="font-mono font-bold text-aebnl-primary">{pendingRenewRow.folio}</span>{" "}
                ({pendingRenewRow.beneficiario_nombre})? Esto creará un nuevo registro de membresía con vigencia de 1 año.
              </p>
              {renewError ? (
                <div className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">
                  {renewError}
                </div>
              ) : null}
              <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6 justify-end">
                <button
                  type="button"
                  className="btn-outline justify-center"
                  onClick={closeRenewModal}
                  disabled={renewingId !== null}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-[30px] border-none
                             bg-aebnl-primary text-white font-extrabold text-[15px] cursor-pointer
                             transition-all duration-200 hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ fontFamily: "inherit" }}
                  onClick={() => void confirmRenewMembership()}
                  disabled={renewingId !== null}
                >
                  {renewingId !== null ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> Renovando…
                    </>
                  ) : (
                    <>
                      <RefreshCw size={18} /> Renovar
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {pendingDeleteRow ? (
        <div
          className="modal-overlay p-3 sm:p-4 overflow-y-auto"
          onClick={() => {
            if (deletingId === null) closeDeleteModal();
          }}
          role="presentation"
        >
          <div
            className="relative mx-auto my-auto w-full max-w-[420px] rounded-[26px] bg-white shadow-[0_10px_40px_rgba(0,0,0,0.2)] border-2 border-aebnl-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-membership-title"
            aria-describedby="delete-membership-desc"
          >
            <div className="px-6 py-4 border-b border-aebnl-border flex items-center justify-between bg-white">
              <h2
                id="delete-membership-title"
                className="text-base font-bold text-aebnl-primary"
              >
                Eliminar membresía
              </h2>
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deletingId !== null}
                className="bg-transparent border-none cursor-pointer text-aebnl-text-muted p-1 rounded-full hover:bg-aebnl-bg disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Cerrar"
              >
                <XCircle size={28} />
              </button>
            </div>
            <div className="p-6">
              <p id="delete-membership-desc" className="text-sm text-aebnl-text leading-relaxed">
                ¿Eliminar la membresía del folio{" "}
                <span className="font-mono font-bold text-aebnl-primary">{pendingDeleteRow.folio}</span>{" "}
                ({pendingDeleteRow.beneficiario_nombre})? Esta acción no se puede deshacer.
              </p>
              {deleteError ? (
                <div className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">
                  {deleteError}
                </div>
              ) : null}
              <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6 justify-end">
                <button
                  type="button"
                  className="btn-outline justify-center"
                  onClick={closeDeleteModal}
                  disabled={deletingId !== null}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-[30px] border-none
                             bg-aebnl-danger text-white font-extrabold text-[15px] cursor-pointer
                             transition-all duration-200 hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ fontFamily: "inherit" }}
                  onClick={() => void confirmDeleteMembership()}
                  disabled={deletingId !== null}
                >
                  {deletingId !== null ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> Eliminando…
                    </>
                  ) : (
                    <>
                      <Trash2 size={18} /> Eliminar
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
