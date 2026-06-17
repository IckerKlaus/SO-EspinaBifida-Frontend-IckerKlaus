import {
  LayoutDashboard,
  CircleDollarSign,
  Users,
  Calendar,
  CreditCard,
  Package,
  LineChart,
  FileText,
  Handshake,
} from "lucide-react";
import type { ReactNode } from "react";

export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
  path: string;
}

export const navItemsByRole: Record<string, NavItem[]> = {
  admin: [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={20} />, path: "/" },
    { id: "accounting", label: "Contabilidad", icon: <CircleDollarSign size={20} />, path: "/contabilidad" },
    { id: "patients", label: "Beneficiarios", icon: <Users size={20} />, path: "/beneficiarios" },
    { id: "appointments", label: "Citas", icon: <Calendar size={20} />, path: "/citas" },
    { id: "memberships", label: "Membresías", icon: <CreditCard size={20} />, path: "/membresias" },
    { id: "inventory", label: "Inventario", icon: <Package size={20} />, path: "/inventario" },
    { id: "comodato", label: "Comodato", icon: <Handshake size={20} />, path: "/comodato" },
    { id: "reports", label: "Reportes", icon: <LineChart size={20} />, path: "/reportes" },
    { id: "audit", label: "Bitácora", icon: <FileText size={20} />, path: "/bitacora" },
  ],
  recepcion: [
    { id: "appointments", label: "Agenda Citas", icon: <Calendar size={20} />, path: "/citas" },
    { id: "patients", label: "Beneficiarios", icon: <Users size={20} />, path: "/beneficiarios" },
    { id: "memberships", label: "Membresías", icon: <CreditCard size={20} />, path: "/membresias" },
    { id: "inventory", label: "Inventario", icon: <Package size={20} />, path: "/inventario" },
    { id: "comodato", label: "Comodato", icon: <Handshake size={20} />, path: "/comodato" },
  ],
  paciente: [
    { id: "dashboard", label: "Mi Portal", icon: <LayoutDashboard size={20} />, path: "/" },
    { id: "appointments", label: "Mis Citas", icon: <Calendar size={20} />, path: "/citas" },
    { id: "memberships", label: "Mi Plan", icon: <CreditCard size={20} />, path: "/membresias" },
  ],
};
