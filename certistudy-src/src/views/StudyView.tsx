import { useRef } from "react";
import { ChevronLeft, ChevronRight, Target } from "lucide-react";
import { useStudyContext } from "../context/StudyContext";
import { nl2br, renderImages } from "../lib/content";
import AnswerArea, { type AnswerAreaHandle } from "../components/study/AnswerArea";
import FeedbackPanel from "../components/study/FeedbackPanel";
import QuestionMeta from "../components/study/QuestionMeta";
import StatCard from "../components/StatCard";
import SessionSummary from "./SessionSummary";
import type { StudyMode } from "../types";

const MODE_LABELS: Record<StudyMode, string> = {
  practicar: "Practicar",
  simulacion: "Simulación de examen",
  errores: "Repasar errores",
  dificiles: "Preguntas difíciles",
};

export default function StudyView() {
  const { session, current, lastResult, idiomaEsp, goNext, goPrev } = useStudyContext();
  const answerRef = useRef<AnswerAreaHandle>(null);

  if (!session) {
    return (
      <div className="mx-auto max-w-md py-16 text-center text-sm text-foreground/50">
        Elige un modo de estudio en el menú lateral para comenzar.
      </div>
    );
  }
  if (session.phase === "summary") return <SessionSummary />;
  if (!current) return null;

  const total = session.queue.length;
  const isLast = session.qIndex === total - 1;
  const isSimulation = session.mode === "simulacion";
  const primaryLabel = isSimulation ? "Ver respuesta" : "Comprobar respuesta";
  const showFeedback = lastResult !== null && !isSimulation;
  const answered = session.aciertos.length + session.errores.length;
  const score = answered === 0 ? 0 : Math.round((session.aciertos.length / answered) * 100);
  const progress = ((session.qIndex + 1) / total) * 100;
  const preguntaHtml = renderImages(nl2br(current.Pregunta), current.id, "p");
  const preguntaEspHtml = current.PreguntaEsp ? nl2br(current.PreguntaEsp) : "";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
      <div className="mb-2 text-xs font-semibold text-foreground/40">
        {MODE_LABELS[session.mode]} · {session.qIndex + 1} / {total}
      </div>
      <div className="mb-5 h-[3px] overflow-hidden rounded-full bg-surface-alt">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      {showFeedback && lastResult && (
        <FeedbackPanel correct={lastResult.correct} pregunta={current} onContinue={goNext} />
      )}

      <div className="mb-5 min-h-70 rounded-2xl border border-border bg-surface p-6 md:p-7">
        <QuestionMeta pregunta={current} index={session.qIndex} total={total} />
        <p
          className="text-[15px] font-medium leading-relaxed text-foreground/90"
          dangerouslySetInnerHTML={{ __html: preguntaHtml }}
        />
        {idiomaEsp && preguntaEspHtml && (
          <div className="mt-4 rounded-lg border-l-[3px] border-warning bg-warning/10 px-4 py-3">
            <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-warning">Español</h4>
            <p
              className="text-sm leading-relaxed text-foreground/80"
              dangerouslySetInnerHTML={{ __html: preguntaEspHtml }}
            />
          </div>
        )}
      </div>

      <div className="mb-5">
        <AnswerArea key={String(current.id)} ref={answerRef} pregunta={current} />
      </div>

      <div className="mb-6 flex overflow-hidden rounded-2xl border border-border bg-surface">
        <button
          type="button"
          onClick={goPrev}
          disabled={session.qIndex === 0}
          className="flex flex-1 items-center justify-center gap-2 border-r border-border py-4 text-sm font-semibold text-foreground/60 transition-colors hover:bg-surface-alt disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={16} /> Anterior
        </button>
        <button
          type="button"
          onClick={() => answerRef.current?.runPrimaryAction()}
          disabled={lastResult !== null}
          className="flex flex-1 items-center justify-center gap-2 border-r border-border py-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Target size={16} /> {primaryLabel}
        </button>
        <button
          type="button"
          onClick={goNext}
          className="flex flex-1 items-center justify-center gap-2 py-4 text-sm font-semibold text-foreground/60 transition-colors hover:bg-surface-alt"
        >
          {isLast ? "Finalizar" : "Siguiente"} <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <StatCard label="Calificación" value={`${score}%`} />
        <StatCard label="Aciertos" value={session.aciertos.length} />
        <StatCard label="Errores" value={session.errores.length} />
        <StatCard label="Total" value={total} />
      </div>
    </div>
  );
}
