import { useState } from "react";
import { X } from "lucide-react";
import { useStudyContext } from "../../context/StudyContext";

const inputClass =
  "w-full rounded-lg border-[1.5px] border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary";
const labelClass = "mb-1.5 block text-[13px] font-semibold text-foreground/70";

export default function PersonalizeModal({ onClose }: { onClose: () => void }) {
  const { personalize } = useStudyContext();
  const [ids, setIds] = useState("");
  const [quantity, setQuantity] = useState("");

  function handleGenerate() {
    if (personalize(ids, parseInt(quantity, 10))) onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-border bg-surface shadow-2xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-display text-base font-bold text-foreground">Personalizar examen</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-foreground/50 transition-colors hover:bg-surface-alt hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4 px-5 py-5">
          <div>
            <label className={labelClass} htmlFor="personalize-ids">
              IDs específicos (separados por coma)
            </label>
            <input
              id="personalize-ids"
              value={ids}
              onChange={(e) => setIds(e.target.value)}
              placeholder="Ej: 1, 5, 12"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="personalize-qty">
              Número de preguntas aleatorias
            </label>
            <input
              id="personalize-qty"
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Ej: 20"
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2.5 border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground/70 transition-colors hover:bg-surface-alt"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-85"
          >
            Generar examen
          </button>
        </div>
      </div>
    </div>
  );
}
