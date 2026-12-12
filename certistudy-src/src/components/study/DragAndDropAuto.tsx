import { forwardRef, useImperativeHandle, useMemo, useState, type DragEvent } from "react";
import { nl2br, parseTemplate } from "../../lib/content";
import { dragSolution } from "../../lib/questions";
import type { Pregunta } from "../../types";
import { cardClass, CorrectAnswerImage, sectionTitleClass, type AnswerHandle } from "./shared";

/**
 * DragAndDrop autocalificado: al menos una respuesta tiene posición (Drag),
 * así que se valida qué respuesta quedó en cada hueco {{dragN}}.
 */
const DragAndDropAuto = forwardRef<AnswerHandle, { pregunta: Pregunta }>(function DragAndDropAuto(
  { pregunta },
  ref,
) {
  const parts = useMemo(() => parseTemplate(pregunta.DragAndDrop), [pregunta.DragAndDrop]);
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [hovered, setHovered] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const byId = useMemo(
    () => new Map(pregunta.Respuestas.map((r) => [r.Id, r])),
    [pregunta.Respuestas],
  );

  function handleDrop(num: string, e: DragEvent) {
    e.preventDefault();
    setHovered(null);
    if (checked) return;
    const id = e.dataTransfer.getData("text/plain");
    if (id) setPlaced((prev) => ({ ...prev, [num]: Number(id) }));
  }

  useImperativeHandle(ref, () => ({
    checkAnswer: () => {
      setChecked(true);
      const solution = dragSolution(pregunta);
      return Array.from(solution.entries()).every(([pos, validIds]) => {
        const id = placed[pos];
        return id != null && validIds.has(id);
      });
    },
  }));

  return (
    <div className={cardClass}>
      <div className="flex flex-col gap-5 md:flex-row">
        <div className="w-full shrink-0 md:w-56">
          <div className={sectionTitleClass}>Opciones</div>
          {pregunta.Respuestas.map((r) => (
            <div
              key={r.Id}
              draggable={!checked}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", String(r.Id))}
              className={`mb-2 select-none rounded-lg border-[1.5px] border-primary/40 bg-primary/10 px-3 py-2 text-[13px] font-medium text-primary transition-transform ${checked ? "cursor-default opacity-70" : "cursor-grab active:scale-[1.02] active:cursor-grabbing"}`}
            >
              {r.Respuesta}
            </div>
          ))}
        </div>
        <div className="flex-1 text-[15px] leading-relaxed text-foreground/90">
          {parts.map((part, i) =>
            part.type === "text" ? (
              <span key={i} dangerouslySetInnerHTML={{ __html: nl2br(part.value) }} />
            ) : (
              <span
                key={i}
                onDragOver={(e) => {
                  if (checked) return;
                  e.preventDefault();
                  setHovered(part.num);
                }}
                onDragLeave={() => setHovered((h) => (h === part.num ? null : h))}
                onDrop={(e) => handleDrop(part.num, e)}
                className={`mx-1 inline-flex min-h-8.5 min-w-35 items-center justify-center rounded-lg border-2 border-dashed px-2 align-middle text-[13px] font-medium text-primary transition-colors ${hovered === part.num ? "border-primary bg-primary/15" : "border-primary/50 bg-primary/5"}`}
              >
                {placed[part.num] != null ? (byId.get(placed[part.num])?.Respuesta ?? "") : ""}
              </span>
            ),
          )}
        </div>
      </div>
      {checked && <CorrectAnswerImage id={pregunta.id} className="mt-6" />}
    </div>
  );
});

export default DragAndDropAuto;
