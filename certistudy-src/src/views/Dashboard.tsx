import { BookOpen, Brain, ClipboardList, Flame, TriangleAlert } from "lucide-react";
import { useStudyContext } from "../context/StudyContext";
import { overallStats, statsByType, tipoLabel } from "../lib/questions";
import type { StudyMode } from "../types";

const MODES: { mode: StudyMode; icon: typeof BookOpen; name: string; desc: string }[] = [
  { mode: "practicar", icon: BookOpen, name: "Practicar", desc: "Sin presión, con retroalimentación inmediata." },
  { mode: "simulacion", icon: ClipboardList, name: "Simulación de examen", desc: "Condiciones similares al examen real." },
  { mode: "errores", icon: TriangleAlert, name: "Repasar errores", desc: "Solo preguntas que has fallado." },
  { mode: "dificiles", icon: Brain, name: "Preguntas difíciles", desc: "Detectadas según tu historial." },
];

const cardTitle = "mb-3.5 text-xs font-bold uppercase tracking-wide text-foreground/40";
const progressTrack = "mb-2.5 h-2.5 overflow-hidden rounded-md bg-surface-alt";
const progressBar = "h-full rounded-md bg-gradient-to-r from-primary to-accent transition-all";

export default function Dashboard() {
  const { visiblePreguntas, studyState, startMode, certification } = useStudyContext();
  const overall = overallStats(visiblePreguntas, studyState.history);
  const byType = statsByType(visiblePreguntas, studyState.history);
  const goalPct = Math.min(100, Math.round((studyState.goal.answered / studyState.goal.target) * 100));
  const streak = studyState.streak.count;

  const weakTypes = [...byType]
    .filter((t) => t.answered >= 3 && t.correct / t.answered < 0.7)
    .sort((a, b) => a.correct / a.answered - b.correct / b.answered);

  const recommendation =
    overall.wrongEver > 0
      ? `Tienes ${overall.wrongEver} pregunta${overall.wrongEver === 1 ? "" : "s"} para repasar.`
      : weakTypes.length > 0
        ? `Practica un poco más de ${tipoLabel(weakTypes[0].type)}.`
        : "Continúa practicando para descubrir tus áreas de oportunidad.";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
      <h2 className="mb-0.5 text-xl font-bold text-foreground">Bienvenido de nuevo 👋</h2>
      <p className="mb-5 text-sm text-foreground/50">
        Certificación <b className="text-foreground/80">{certification}</b> · Continúa preparándote.
      </p>

      <div className="mb-4.5 flex flex-wrap items-center gap-6 rounded-2xl border border-border bg-surface p-5.5">
        <div>
          <div className="text-4xl font-extrabold text-primary">{overall.pct}%</div>
          <div className="mt-1 text-xs text-foreground/50">dominio general</div>
        </div>
        <div className="min-w-45 flex-1">
          <div className={progressTrack}>
            <div className={progressBar} style={{ width: `${overall.pct}%` }} />
          </div>
          <div className="flex flex-wrap gap-4.5 text-[13px] text-foreground/70">
            <span>
              Preguntas:{" "}
              <b className="text-foreground">
                {overall.answered} / {overall.total}
              </b>
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame size={14} className="text-warning" /> {streak} día{streak === 1 ? "" : "s"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => startMode("practicar")}
            className="mt-3.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-85"
          >
            Continuar estudiando →
          </button>
        </div>
      </div>

      <div className="mb-4.5 grid grid-cols-1 gap-4.5 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5.5">
          <div className={cardTitle}>🎯 Objetivo de hoy</div>
          <div className="mb-2 text-sm font-semibold text-foreground">
            Responder {studyState.goal.answered} / {studyState.goal.target} preguntas
          </div>
          <div className={progressTrack}>
            <div className={progressBar} style={{ width: `${goalPct}%` }} />
          </div>
          <div className="text-[13px] text-foreground/50">
            {studyState.goal.answered >= studyState.goal.target
              ? "¡Objetivo del día completado! 🎉"
              : `¡Solo faltan ${studyState.goal.target - studyState.goal.answered} preguntas!`}
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5.5">
          <div className={cardTitle}>💡 Próximo paso recomendado</div>
          <p className="text-sm leading-relaxed text-foreground/75">{recommendation}</p>
        </div>
      </div>

      <div className="mb-3 mt-1.5 text-xs font-bold uppercase tracking-wide text-foreground/40">
        Modos de aprendizaje
      </div>
      <div className="mb-4.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {MODES.map(({ mode, icon: Icon, name, desc }) => (
          <button
            key={mode}
            type="button"
            onClick={() => startMode(mode)}
            className="rounded-2xl border border-border bg-surface p-4.5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-black/10"
          >
            <Icon size={22} className="mb-2 text-primary" />
            <div className="mb-0.5 text-sm font-bold text-foreground">{name}</div>
            <div className="text-xs leading-snug text-foreground/50">{desc}</div>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5.5">
        <div className={cardTitle}>Áreas de estudio</div>
        {byType.map((t) => {
          const pct = t.answered === 0 ? 0 : Math.round((t.correct / t.answered) * 100);
          return (
            <button
              key={t.type}
              type="button"
              onClick={() => startMode("practicar", t.type)}
              className="block w-full border-b border-border/60 py-2.5 text-left last:border-none"
            >
              <div className="mb-1.5 flex justify-between text-[13px] font-semibold text-foreground">
                <span>{tipoLabel(t.type)}</span>
                <span className="text-primary">{pct}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-md bg-surface-alt">
                <div className="h-full rounded-md bg-primary transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-1 text-[11px] text-foreground/40">
                {t.answered} / {t.total} practicadas
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
