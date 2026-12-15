import { useState, type FormEvent } from "react";
import { Plus, Trash, X } from "lucide-react";
import { useStudyContext } from "../../context/StudyContext";
import { TIPOS, tipoLabel } from "../../lib/questions";
import type { Pregunta, PreguntaInput } from "../../types";

interface RespuestaDraft {
  respuesta: string;
  respuestaEsp: string;
  dropDown: string;
  drag: string;
  correcto: boolean;
}

function emptyRespuesta(): RespuestaDraft {
  return { respuesta: "", respuestaEsp: "", dropDown: "0", drag: "", correcto: false };
}

const inputClass =
  "w-full rounded-lg border-[1.5px] border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary";
const labelClass = "mb-1.5 block text-[13px] font-semibold text-foreground/70";

/** Formulario para crear (pregunta = null) o editar una pregunta. */
export default function QuestionForm({
  pregunta,
  onClose,
}: {
  pregunta: Pregunta | null;
  onClose: () => void;
}) {
  const { createQuestion, updateQuestion } = useStudyContext();
  const [tipo, setTipo] = useState(pregunta?.TipoPregunta ?? "Normal");
  const [texto, setTexto] = useState(pregunta?.Pregunta ?? "");
  const [textoEsp, setTextoEsp] = useState(pregunta?.PreguntaEsp ?? "");
  const [urlOrigen, setUrlOrigen] = useState(pregunta?.UrlOrigen ?? "");
  const [dragTemplate, setDragTemplate] = useState(pregunta?.DragAndDrop ?? "");
  const [dropTemplate, setDropTemplate] = useState(pregunta?.DropDown ?? "");
  const [respuestas, setRespuestas] = useState<RespuestaDraft[]>(() =>
    pregunta && pregunta.Respuestas.length > 0
      ? pregunta.Respuestas.map((r) => ({
          respuesta: r.Respuesta,
          respuestaEsp: r.RespuestaEsp ?? "",
          dropDown: String(r.DropDown ?? "0"),
          drag: r.Drag ?? "",
          correcto: r.Correcto,
        }))
      : [emptyRespuesta(), emptyRespuesta()],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateRespuesta(index: number, patch: Partial<RespuestaDraft>) {
    setRespuestas((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function addRespuesta() {
    setRespuestas((prev) => [...prev, emptyRespuesta()]);
  }

  function removeRespuesta(index: number) {
    setRespuestas((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!texto.trim()) {
      setError("El texto de la pregunta es obligatorio.");
      return;
    }
    if (respuestas.some((r) => !r.respuesta.trim())) {
      setError("Cada respuesta necesita texto.");
      return;
    }
    if (
      tipo === "DragAndDrop" &&
      respuestas.some((r) => r.drag.trim() !== "" && !/^\d+(\s*,\s*\d+)*$/.test(r.drag.trim()))
    ) {
      setError(
        "La posición de cada respuesta debe ser un número, o varios separados por comas (ej: 2,3).",
      );
      return;
    }

    const input: PreguntaInput = {
      TipoPregunta: tipo,
      Pregunta: texto,
      PreguntaEsp: textoEsp,
      UrlOrigen: urlOrigen,
      DragAndDrop: tipo === "DragAndDrop" ? dragTemplate : "",
      DropDown: tipo === "DropDown" ? dropTemplate : "",
      Respuestas: respuestas.map((r) => ({
        Respuesta: r.respuesta,
        RespuestaEsp: r.respuestaEsp,
        DropDown: tipo === "DropDown" ? r.dropDown : "0",
        Drag: tipo === "DragAndDrop" && r.drag.trim() !== "" ? r.drag.trim() : undefined,
        Correcto: r.correcto,
      })),
    };

    setSaving(true);
    try {
      if (pregunta) await updateQuestion(Number(pregunta.id), input);
      else await createQuestion(input);
      onClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="flex h-full w-full max-w-2xl flex-col rounded-xl border border-border bg-surface shadow-2xl shadow-black/50"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-display text-base font-bold text-foreground">
            {pregunta ? `Editar pregunta #${pregunta.id}` : "Agregar pregunta"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-foreground/50 transition-colors hover:bg-surface-alt hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-400">
              {error}
            </div>
          )}

          <div>
            <label className={labelClass}>Tipo de pregunta</label>
            <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={inputClass}>
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {tipoLabel(t)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Pregunta (inglés)</label>
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={4}
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className={labelClass}>Pregunta (español)</label>
            <textarea
              value={textoEsp}
              onChange={(e) => setTextoEsp(e.target.value)}
              rows={3}
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className={labelClass}>URL de origen (opcional)</label>
            <input
              value={urlOrigen}
              onChange={(e) => setUrlOrigen(e.target.value)}
              className={inputClass}
              placeholder="https://..."
            />
          </div>

          {tipo === "DropDown" && (
            <div>
              <label className={labelClass}>Plantilla de la oración</label>
              <textarea
                value={dropTemplate}
                onChange={(e) => setDropTemplate(e.target.value)}
                rows={2}
                className={`${inputClass} resize-y`}
                placeholder="Ej: An ETL process requires {{drop1}}"
              />
              <p className="mt-1.5 text-[11px] text-foreground/40">
                Usa marcadores <code>{"{{drop1}}"}</code>, <code>{"{{drop2}}"}</code>… y asigna el
                mismo número en el campo "Grupo" de cada respuesta que deba aparecer en ese hueco.
              </p>
            </div>
          )}

          {tipo === "DragAndDrop" && (
            <div>
              <label className={labelClass}>Plantilla de arrastrar y soltar</label>
              <textarea
                value={dragTemplate}
                onChange={(e) => setDragTemplate(e.target.value)}
                rows={3}
                className={`${inputClass} resize-y`}
                placeholder="Ej: {{drag1}} Descripción del primer hueco..."
              />
              {!/\{\{drag\d+\}\}/.test(dragTemplate) && (
                <p className="mt-1.5 text-[11px] text-warning">
                  Sin marcadores {"{{dragN}}"} se generarán huecos automáticos numerados.
                </p>
              )}
              <p className="mt-1.5 text-[11px] text-foreground/40">
                Usa marcadores <code>{"{{drag1}}"}</code>, <code>{"{{drag2}}"}</code>… uno por cada
                zona donde se suelta una opción, y pon en el campo "Posición" de cada respuesta el
                número que le corresponde (ej: <code>2</code> para <code>{"{{drag2}}"}</code>) — si
                una respuesta es válida en más de un hueco, separa los números con comas (ej:{" "}
                <code>2,3</code>). En cuanto una respuesta tenga posición, la pregunta se
                autocalifica: no hace falta completarlas todas (las que dejes vacías son distractores
                que no se validan) y varias respuestas pueden compartir la misma posición si más de
                una es válida ahí. Si ninguna respuesta tiene posición, seguirás autoevaluándote con
                la imagen de respuesta.
              </p>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className={labelClass.replace("mb-1.5", "mb-0")}>Respuestas</span>
              <button
                type="button"
                onClick={addRespuesta}
                className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Plus size={13} /> Agregar respuesta
              </button>
            </div>
            <div className="space-y-3">
              {respuestas.map((r, i) => (
                <div
                  key={i}
                  className={`rounded-lg border-[1.5px] p-3 ${r.correcto ? "border-success/40 bg-success/5" : "border-border"}`}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-foreground/40">
                      <input
                        type="checkbox"
                        checked={r.correcto}
                        onChange={(e) => updateRespuesta(i, { correcto: e.target.checked })}
                        className="accent-success"
                      />
                      Correcta
                    </label>
                    {respuestas.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRespuesta(i)}
                        className="text-foreground/35 hover:text-red-400"
                      >
                        <Trash size={14} />
                      </button>
                    )}
                  </div>
                  <input
                    value={r.respuesta}
                    onChange={(e) => updateRespuesta(i, { respuesta: e.target.value })}
                    placeholder="Texto en inglés"
                    className={`${inputClass} mb-1.5`}
                  />
                  <input
                    value={r.respuestaEsp}
                    onChange={(e) => updateRespuesta(i, { respuestaEsp: e.target.value })}
                    placeholder="Texto en español"
                    className={tipo === "DropDown" ? `${inputClass} mb-1.5` : inputClass}
                  />
                  {tipo === "DropDown" && (
                    <input
                      value={r.dropDown}
                      onChange={(e) => updateRespuesta(i, { dropDown: e.target.value })}
                      placeholder="Grupo (ej: 1)"
                      className={`${inputClass} w-32`}
                    />
                  )}
                  {tipo === "DragAndDrop" && (
                    <input
                      value={r.drag}
                      onChange={(e) => updateRespuesta(i, { drag: e.target.value })}
                      placeholder="Posición(es) (ej: 1 o 2,3)"
                      className={`${inputClass} w-40`}
                    />
                  )}
                </div>
              ))}
            </div>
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
            type="submit"
            disabled={saving}
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            {saving ? "Guardando…" : pregunta ? "Guardar cambios" : "Crear pregunta"}
          </button>
        </div>
      </form>
    </div>
  );
}
