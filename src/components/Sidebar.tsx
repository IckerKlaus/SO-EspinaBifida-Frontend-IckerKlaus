import { useLocation, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import aebnlLogo from "@assets/aebnllogo.jpg";
import { navItemsByRole } from "@constants/navigation";

interface SidebarProps {
  role: string;
  onLogout: () => void;
}

export default function Sidebar({ role, onLogout }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const items = navItemsByRole[role] ?? navItemsByRole.admin;

  const roleName: Record<string, string> = {
    admin: "Admin",
    recepcion: "Recepción",
    paciente: "Familia García L.",
  };
  const roleSub: Record<string, string> = {
    admin: "Administrador",
    recepcion: "Trabajo Social",
    paciente: "Beneficiario Activo",
  };

  return (
    <div className="w-[260px] bg-aebnl-primary flex flex-col shrink-0 relative overflow-hidden">
      {/* Glow decoration */}
      <div className="absolute -top-20 -right-20 w-[200px] h-[200px] rounded-full pointer-events-none"
           style={{ background: "rgba(156,214,246,0.08)" }} />

      {/* Logo */}
      <div className="p-6 border-b border-white/[0.08] mb-2">
        <div className="bg-white p-3 px-4 rounded-xl flex justify-center">
          <img src={aebnlLogo} alt="AEBNL Logo" className="w-full object-contain" />
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5 overflow-y-auto">
        {items.map((item) => {
          const active = location.pathname === item.path;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={`flex items-center gap-3 px-4 py-3 rounded-[10px] cursor-pointer
                transition-all duration-200 border text-sm text-left w-full
                ${active
                  ? "bg-[rgba(156,214,246,0.15)] text-aebnl-accent font-bold border-[rgba(156,214,246,0.2)]"
                  : "bg-transparent text-white/60 font-medium border-transparent hover:bg-white/[0.06]"
                }`}
            >
              <span className="w-6 text-center text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer / User */}
      <div className="px-5 py-4 border-t border-white/[0.08] flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-full bg-aebnl-gold flex items-center justify-center
                        font-extrabold text-sm text-aebnl-primary">
          {(roleName[role] ?? "AA").substring(0, 2).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-white text-[13px] font-bold">{roleName[role]}</div>
          <div className="text-white/40 text-[11px]">{roleSub[role]}</div>
        </div>
        <button
          onClick={onLogout}
          className="bg-transparent border-none cursor-pointer text-white/40 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/[0.08]"
          title="Cerrar sesión"
        >
          <LogOut size={18} />
        </button>
      </div>
    </div>
  );
}
