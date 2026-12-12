import { TriangleAlert, X } from "lucide-react";

interface Props {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  danger = true,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-border bg-surface shadow-2xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
            <TriangleAlert size={17} className={danger ? "text-red-400" : "text-warning"} />
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md p-1 text-foreground/50 transition-colors hover:bg-surface-alt hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-5">
          <p className="text-sm leading-relaxed text-foreground/70">{message}</p>
          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground/70 transition-colors hover:bg-surface-alt"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${danger ? "bg-red-500 text-white hover:bg-red-600" : "bg-primary text-background hover:bg-primary-dim"}`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
