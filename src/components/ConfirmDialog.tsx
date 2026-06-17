import { XCircle } from "lucide-react";

type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Volver",
  variant = "primary",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const confirmCls = variant === "danger" ? "btn-danger justify-center" : "btn-primary justify-center";

  return (
    <div
      className="modal-overlay p-3 sm:p-4 z-[100]"
      onClick={onCancel}
      role="presentation"
    >
      <div
        className="relative mx-auto my-auto w-full max-w-[420px] rounded-[26px] bg-white shadow-[0_10px_40px_rgba(0,0,0,0.2)] border-2 border-aebnl-border overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
      >
        <div className="px-6 py-4 border-b border-aebnl-border flex items-center justify-between bg-white">
          <h2 id="confirm-dialog-title" className="text-base font-bold text-aebnl-primary">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="bg-transparent border-none cursor-pointer text-aebnl-text-muted p-1 rounded-full hover:bg-aebnl-bg"
            aria-label="Cerrar"
          >
            <XCircle size={28} />
          </button>
        </div>
        <div className="p-6">
          <p id="confirm-dialog-desc" className="text-sm text-aebnl-text leading-relaxed">
            {description}
          </p>
          <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6 justify-end">
            <button type="button" className="btn-outline justify-center" onClick={onCancel}>
              {cancelLabel}
            </button>
            <button type="button" className={confirmCls} onClick={onConfirm}>
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
