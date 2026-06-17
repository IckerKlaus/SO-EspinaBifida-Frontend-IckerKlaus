import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "@components/Sidebar";
import Header from "@components/Header";
import NewRecordModal from "@components/modals/NewRecordModal";
import FloatingChat from "@components/FloatingChat";

const headerTitles: Record<string, Record<string, string>> = {
  default: {
    "/": "Dashboard",
    "/beneficiarios": "Gestión de Beneficiarios",
    "/beneficiarios/registrar": "Registrar Beneficiario",
    "/citas": "Agenda de Citas",
    "/membresias": "Membresías",
    "/inventario": "Inventario",
    "/comodato": "Contrato de comodato",
    "/contabilidad": "Contabilidad",
    "/reportes": "Reporte por periodo",
    "/bitacora": "Bitácora",
  },
  paciente: {
    "/": "Portal del Beneficiario",
    "/citas": "Mis Citas",
    "/membresias": "Mi Plan y Membresía",
  },
};

interface AppLayoutProps {
  role: string;
  onLogout: () => void;
}

export default function AppLayout({ role, onLogout }: AppLayoutProps) {
  const location = useLocation();
  const [showNewRecord, setShowNewRecord] = useState(false);

  const titles = role === "paciente" ? { ...headerTitles.default, ...headerTitles.paciente } : headerTitles.default;
  const title = titles[location.pathname] ?? "Sección";

  return (
    <div className="flex h-screen overflow-hidden" style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif' }}>
      <Sidebar role={role} onLogout={onLogout} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title={title} onNewClick={() => setShowNewRecord(true)} />
        <div className="flex-1 overflow-auto p-8 flex flex-col w-full box-border">
          <Outlet />
        </div>
      </div>

      {showNewRecord && <NewRecordModal onClose={() => setShowNewRecord(false)} />}
      <FloatingChat />
    </div>
  );
}
