import { Star } from "lucide-react";
import { useStudyContext } from "../../context/StudyContext";
import { difficultyOf, tipoLabel, type DifficultyLevel } from "../../lib/questions";
import type { Pregunta } from "../../types";

const LEVEL_CLASSES: Record<DifficultyLevel, string> = {
  new: "bg-surface-alt text-foreground/50",
  easy: "bg-success/15 text-success",
  mid: "bg-warning/15 text-warning",
  hard: "bg-red-500/15 text-red-400",
};

/** Encabezado de la pregunta: posición, dificultad, tipo y marcador. */
export default function QuestionMeta({
  pregunta,
  index,
  total,
}: {
  pregunta: Pregunta;
  index: number;
  total: number;
}) {
  const { studyState, session, toggleFlag } = useStudyContext();
  const difficulty = difficultyOf(pregunta.id, studyState.history);
  const flagged = session?.flagged.has(String(pregunta.id)) ?? false;

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
      <span className="rounded-full bg-surface-alt px-3 py-1 text-[13px] font-semibold text-foreground/60">
        Pregunta {index + 1} de {total} <span className="opacity-50">· #{pregunta.id}</span>
      </span>
      <div className="flex items-center gap-2">
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${LEVEL_CLASSES[difficulty.level]}`}>
          {difficulty.label}
        </span>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-primary">
          {tipoLabel(pregunta.TipoPregunta)}
        </span>
        {session?.mode === "simulacion" && (
          <button
            type="button"
            onClick={toggleFlag}
            title="Marcar pregunta"
            className={`flex items-center justify-center rounded-lg border p-1.5 transition-colors ${flagged ? "border-warning bg-warning/10 text-warning" : "border-border text-foreground/50 hover:bg-surface-alt"}`}
          >
            <Star size={15} fill={flagged ? "currentColor" : "none"} />
          </button>
        )}
      </div>
    </div>
  );
}
