import { Plus } from "lucide-react";

interface HeaderProps {
  title: string;
  onNewClick: () => void;
}

export default function Header({ title, onNewClick }: HeaderProps) {
  return (
    <div className="px-8 py-5 flex items-center justify-between bg-white
                    border-b border-aebnl-border shrink-0">
      <h1 className="text-[28px] font-extrabold text-aebnl-primary tracking-[-0.02em]">
        {title}
      </h1>
      <button className="btn-primary" onClick={onNewClick}>
        <Plus size={18} /> Nuevo Registro de Servicio
      </button>
    </div>
  );
}
