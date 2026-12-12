import { ArrowUpRight, Check, X } from "lucide-react";
import type { Pregunta } from "../../types";

interface Props {
  correct: boolean;
  pregunta: Pregunta;
  onContinue: () => void;
}

/** Retroalimentación inmediata (todos los modos excepto simulación). */
export default function FeedbackPanel({ correct, pregunta, onContinue }: Props) {
  return (
    <div
      className={`mb-5 rounded-2xl border-[1.5px] p-5 md:p-6 ${correct ? "border-success/50 bg-success/10" : "border-red-500/50 bg-red-500/10"}`}
    >
      <div
        className={`mb-1.5 flex items-center gap-2 text-base font-bold ${correct ? "text-success" : "text-red-400"}`}
      >
        {correct ? <Check size={18} /> : <X size={18} />}
        {correct ? "¡Correcto!" : "No exactamente"}
      </div>
      <p className="mb-3 text-sm text-foreground/70">
        {correct
          ? "Muy bien, esa es la respuesta correcta."
          : "Revisa la respuesta correcta señalada arriba."}
      </p>
      {pregunta.UrlOrigen && (
        <button
          type="button"
          onClick={() => window.open(pregunta.UrlOrigen, "_blank", "noopener")}
          className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          Ver explicación en la fuente <ArrowUpRight size={14} />
        </button>
      )}
      <button
        type="button"
        onClick={onContinue}
        className="block w-full rounded-lg bg-primary py-3 text-center text-sm font-semibold text-background transition-opacity hover:opacity-85"
      >
        Continuar →
      </button>
    </div>
  );
}
