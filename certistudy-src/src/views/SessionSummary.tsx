import { useMemo } from "react";
import { PartyPopper } from "lucide-react";
import { useStudyContext } from "../context/StudyContext";
import { tipoLabel } from "../lib/questions";

const goodChip =
  "rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-semibold text-success";
const badChip =
  "rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-400";
const sectionTitle = "mb-2.5 text-xs font-bold uppercase tracking-wider text-foreground/40";

/** Pantalla al terminar la sesión: % de aciertos y tipos fuertes/débiles. */
export default function SessionSummary() {
  const { session, backToDashboard } = useStudyContext();

  const { good, bad } = useMemo(() => {
    const byType: Record<string, { ok: number; total: number }> = {};
    if (session) {
      [
        ...session.aciertos.map((a) => ({ ...a, ok: true })),
        ...session.errores.map((e) => ({ ...e, ok: false })),
      ].forEach((r) => {
        if (!byType[r.tipo]) byType[r.tipo] = { ok: 0, total: 0 };
        const t = byType[r.tipo];
        t.total++;
        if (r.ok) t.ok++;
      });
    }
    const good: string[] = [];
    const bad: string[] = [];
    Object.entries(byType).forEach(([tipo, t]) => {
      (t.ok / t.total >= 0.7 ? good : bad).push(tipo);
    });
    return { good, bad };
  }, [session]);

  if (!session) return null;

  const answered = session.aciertos.length + session.errores.length;
  const pct = answered === 0 ? 0 : Math.round((session.aciertos.length / answered) * 100);

  return (
    <div className="mx-auto max-w-lg py-10 text-center">
      <PartyPopper className="mx-auto mb-2 text-primary" size={40} />
      <h2 className="mb-3 text-xl font-bold text-foreground">Sesión completada</h2>
      <div className="text-5xl font-extrabold text-primary">{pct}%</div>
      <p className="mb-6 text-sm text-foreground/50">
        Respondiste correctamente {session.aciertos.length} / {answered}
      </p>

      <div className="mb-4 text-left">
        <h4 className={sectionTitle}>Lo hiciste bien en</h4>
        <div className="flex flex-wrap gap-1.5">
          {good.length ? (
            good.map((t) => (
              <span key={t} className={goodChip}>
                ✓ {tipoLabel(t)}
              </span>
            ))
          ) : (
            <span className="text-sm text-foreground/40">—</span>
          )}
        </div>
      </div>

      <div className="mb-5 text-left">
        <h4 className={sectionTitle}>Necesitas repasar</h4>
        <div className="flex flex-wrap gap-1.5">
          {bad.length ? (
            bad.map((t) => (
              <span key={t} className={badChip}>
                ⚠ {tipoLabel(t)}
              </span>
            ))
          ) : (
            <span className={goodChip}>✓ Ninguna</span>
          )}
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-primary/25 bg-primary/10 p-4 text-left text-[13.5px] text-foreground/75">
        <b className="text-foreground">Próximo paso recomendado</b>
        <br />
        {bad.length
          ? `Practica más preguntas de ${tipoLabel(bad[0])}.`
          : "¡Excelente desempeño en esta sesión!"}
      </div>

      <button
        type="button"
        onClick={backToDashboard}
        className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-85"
      >
        Volver al inicio
      </button>
    </div>
  );
}
