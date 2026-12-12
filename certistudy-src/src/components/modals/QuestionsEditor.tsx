import { useMemo, useState } from "react";
import { Braces, Pencil, Plus, Search, Trash, X } from "lucide-react";
import { useStudyContext } from "../../context/StudyContext";
import { isAutoGradedDrag, tipoLabel } from "../../lib/questions";
import type { Pregunta } from "../../types";
import ConfirmDialog from "./ConfirmDialog";
import QuestionForm from "./QuestionForm";
import JsonQuestionModal from "./JsonQuestionModal";

type FormState = { kind: "create" } | { kind: "edit"; pregunta: Pregunta };

/** Grilla "Edición de preguntas": buscar, crear, editar, eliminar y ocultar. */
export default function QuestionsEditor({ onClose }: { onClose: () => void }) {
  const { preguntas, deleteQuestion, setQuestionOculta } = useStudyContext();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<FormState | null>(null);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Pregunta | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingIds, setTogglingIds] = useState<Set<number>>(new Set());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return preguntas;
    return preguntas.filter(
      (p) =>
        String(p.id).includes(q) ||
        p.Pregunta.toLowerCase().includes(q) ||
        (p.PreguntaEsp ?? "").toLowerCase().includes(q) ||
        p.TipoPregunta.toLowerCase().includes(q),
    );
  }, [preguntas, search]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteQuestion(Number(toDelete.id));
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  async function toggleOculta(id: number, oculta: boolean) {
    setTogglingIds((prev) => new Set(prev).add(id));
    try {
      await setQuestionOculta(id, oculta);
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  const th = "border-b border-border py-2 pr-3";
  const td = "border-b border-border/60 py-2.5 pr-3";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-5xl flex-col rounded-xl border border-border bg-surface shadow-2xl shadow-black/50">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-display text-base font-bold text-foreground">Edición de preguntas</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-foreground/50 transition-colors hover:bg-surface-alt hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center gap-3 border-b border-border px-5 py-3.5">
          <div className="relative flex-1">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foreground/35"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por id, tipo o texto..."
              className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm text-foreground outline-none transition-colors focus:border-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => setForm({ kind: "create" })}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-85"
          >
            <Plus size={16} /> Agregar
          </button>
          <button
            type="button"
            onClick={() => setJsonOpen(true)}
            title="Agregar pregunta(s) pegando o cargando JSON"
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-semibold text-foreground/75 transition-colors hover:bg-surface-alt"
          >
            <Braces size={16} /> JSON
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {preguntas.length === 0 ? (
            <p className="py-10 text-center text-sm text-foreground/40">
              No hay preguntas todavía. Usa "Agregar" para crear la primera.
            </p>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-foreground/40">
              Ninguna pregunta coincide con la búsqueda.
            </p>
          ) : (
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-foreground/40">
                  <th className={th}>#</th>
                  <th className={th}>Tipo</th>
                  <th className={th}>Pregunta</th>
                  <th className={`${th} text-center`}>Respuestas</th>
                  <th className={`${th} text-center`}>No mostrar</th>
                  <th className={`${th} text-right`}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className={`align-top ${p.Oculta ? "opacity-50" : ""}`}>
                    <td className={`${td} text-foreground/50`}>{p.id}</td>
                    <td className={td}>
                      <span className="mr-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primary">
                        {tipoLabel(p.TipoPregunta)}
                      </span>
                      {p.TipoPregunta === "DragAndDrop" &&
                        (isAutoGradedDrag(p) ? (
                          <span
                            title="Al menos una respuesta tiene posición (Drag) — se autocalifica"
                            className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-success"
                          >
                            Auto
                          </span>
                        ) : (
                          <span
                            title="Ninguna respuesta tiene posición (Drag) — se autoevalúa manualmente"
                            className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-warning"
                          >
                            Manual
                          </span>
                        ))}
                    </td>
                    <td className={`max-w-md truncate ${td} text-foreground/85`} title={p.Pregunta}>
                      {p.Pregunta}
                    </td>
                    <td className={`${td} text-center text-foreground/60`}>{p.Respuestas.length}</td>
                    <td className={`${td} text-center`}>
                      <input
                        type="checkbox"
                        className="accent-primary"
                        checked={p.Oculta}
                        disabled={togglingIds.has(Number(p.id))}
                        onChange={(e) => void toggleOculta(Number(p.id), e.target.checked)}
                        title="Excluir esta pregunta de Practicar, Simulación, Errores, Difíciles, Personalizar y del Dashboard"
                      />
                    </td>
                    <td className={td}>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setForm({ kind: "edit", pregunta: p })}
                          title="Editar"
                          className="rounded-md p-1.5 text-foreground/50 transition-colors hover:bg-surface-alt hover:text-foreground"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setToDelete(p)}
                          title="Eliminar"
                          className="rounded-md p-1.5 text-foreground/50 transition-colors hover:bg-red-500/10 hover:text-red-400"
                        >
                          <Trash size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="border-t border-border px-5 py-3 text-[11px] text-foreground/35">
          {filtered.length} de {preguntas.length} pregunta{preguntas.length === 1 ? "" : "s"}
        </div>
      </div>

      {form && (
        <QuestionForm
          pregunta={form.kind === "edit" ? form.pregunta : null}
          onClose={() => setForm(null)}
        />
      )}
      {jsonOpen && <JsonQuestionModal onClose={() => setJsonOpen(false)} />}
      {toDelete && (
        <ConfirmDialog
          title="Eliminar pregunta"
          message={`¿Eliminar la pregunta #${toDelete.id}? También se borrará su historial de aciertos/errores. Esta acción no se puede deshacer.`}
          confirmLabel={deleting ? "Eliminando…" : "Eliminar"}
          onCancel={() => setToDelete(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}
