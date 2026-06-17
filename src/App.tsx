import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import AppLayout from "@layouts/AppLayout";
import LoginPage from "@pages/LoginPage";
import PreRegistro from "@pages/PreRegistro";
import DashboardPage from "@pages/DashboardPage";
import PatientsPage from "@pages/Patients/PatientsPage";
import RegisterPatientPage from "@pages/Patients/RegisterPatientPage";
import AppointmentsPage from "@pages/AppointmentsPage";
import MembershipsPage from "@pages/Memberships/MembershipsPage";
import InventoryPage from "@pages/InventoryPage";
import AccountingPage from "@pages/AccountingPage";
import ReportsPage from "@pages/ReportsPage";
import AuditPage from "@pages/AuditPage";
import ComodatoPage from "@pages/ComodatoPage";
import { useAuth } from "@contexts/AuthContext";
import { Loader2 } from "lucide-react";

export default function App() {
  const { user, loading, logout } = useAuth();
  const role = "admin";

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-aebnl-text-muted">
        <Loader2 className="animate-spin" size={36} />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/pre-registro" element={<PreRegistro />} />
        <Route
          path="*"
          element={
            !user ? (
              <LoginPage />
            ) : (
              <Routes>
                <Route element={<AppLayout role={role} onLogout={() => void logout()} />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/beneficiarios" element={<PatientsPage />} />
                  <Route path="/beneficiarios/registrar" element={<RegisterPatientPage />} />
                  <Route path="/citas" element={<AppointmentsPage />} />
                  <Route path="/membresias" element={<MembershipsPage />} />
                  <Route path="/inventario" element={<InventoryPage />} />
                  <Route path="/comodato" element={<ComodatoPage />} />
                  <Route path="/contabilidad" element={<AccountingPage />} />
                  <Route path="/reportes" element={<ReportsPage />} />
                  <Route path="/bitacora" element={<AuditPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            )
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
