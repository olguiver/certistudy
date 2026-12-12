import { useStudyContext } from "../context/StudyContext";
import { overallStats, statsByType, tipoLabel } from "../lib/questions";
import StatCard from "../components/StatCard";
import type { StudySessionDay } from "../types";

const cardTitle = "mb-3.5 text-xs font-bold uppercase tracking-wide text-foreground/40";

/** Gráfica SVG de precisión de los últimos 7 días con actividad. */
function AccuracyChart({ sessions }: { sessions: StudySessionDay[] }) {
  const days = sessions.slice(-7);
  if (days.length === 0) {
    return (
      <div className="py-5 text-center text-sm text-foreground/40">
        Aún no hay datos suficientes. ¡Contesta algunas preguntas!
      </div>
    );
  }

  const width = 620;
  const height = 160;
  const pad = 30;
  const step = (width - pad * 2) / Math.max(1, days.length - 1);
  const points = days.map((d, i) => {
    const pct = d.total === 0 ? 0 : (d.correct / d.total) * 100;
    return {
      x: pad + i * step,
      y: height - pad - (pct / 100) * (height - pad * 2),
      date: d.date,
    };
  });
  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-[150px] w-full">
      <path d={path} fill="none" stroke="var(--color-primary)" strokeWidth={2.5} />
      {points.map((p) => (
        <circle key={p.date} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={4} fill="var(--color-primary)" />
      ))}
      {points.map((p) => {
        const weekday = new Date(`${p.date}T00:00:00`)
          .toLocaleDateString("es-MX", { weekday: "short" })
          .replace(".", "");
        return (
          <text
            key={p.date}
            x={p.x.toFixed(1)}
            y={height - 6}
            fontSize={10}
            fill="currentColor"
            className="text-foreground/40"
            textAnchor="middle"
          >
            {weekday}
          </text>
        );
      })}
    </svg>
  );
}

export default function ProgressView() {
  const { visiblePreguntas, studyState } = useStudyContext();
  const overall = overallStats(visiblePreguntas, studyState.history);
  const byType = statsByType(visiblePreguntas, studyState.history);
  const weakTypes = byType.filter((t) => t.answered >= 3 && t.correct / t.answered < 0.7);
  const streak = studyState.streak.count;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
      <h2 className="mb-0.5 text-xl font-bold text-foreground">Mi progreso</h2>
      <p className="mb-5 text-sm text-foreground/50">Tu evolución acumulada en el banco de preguntas.</p>

      <div className="mb-4.5 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <StatCard label="Dominio" value={`${overall.pct}%`} />
        <StatCard label="Practicadas" value={overall.answered} />
        <StatCard label="Aciertos" value={overall.correct} />
        <StatCard label="Errores" value={overall.wrongEver} />
      </div>

      <div className="mb-4.5 rounded-2xl border border-border bg-surface p-5.5">
        <div className="mb-3.5 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-foreground/40">
          <span>Precisión últimos días</span>
          <span className="text-sm font-bold normal-case text-foreground">
            🔥 {streak} día{streak === 1 ? "" : "s"}
          </span>
        </div>
        <AccuracyChart sessions={studyState.sessions} />
      </div>

      <div className="grid grid-cols-1 gap-4.5 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5.5">
          <div className={cardTitle}>Áreas de estudio</div>
          {byType.map((t) => {
            const pct = t.answered === 0 ? 0 : Math.round((t.correct / t.answered) * 100);
            return (
              <div key={t.type} className="border-b border-border/60 py-2.5 last:border-none">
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
              </div>
            );
          })}
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5.5">
          <div className={cardTitle}>Áreas para reforzar</div>
          <div className="flex flex-wrap gap-1.5">
            {weakTypes.length ? (
              weakTypes.map((t) => (
                <span
                  key={t.type}
                  className="rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-400"
                >
                  ⚠ {tipoLabel(t.type)}
                </span>
              ))
            ) : (
              <span className="rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                ✓ Sin áreas débiles detectadas
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
