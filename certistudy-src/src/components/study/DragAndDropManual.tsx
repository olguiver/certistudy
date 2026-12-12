import { useMemo, useState, type DragEvent } from "react";
import { nl2br, parseTemplate } from "../../lib/content";
import type { Pregunta } from "../../types";
import { cardClass, CorrectAnswerImage, sectionTitleClass } from "./shared";

interface Props {
  pregunta: Pregunta;
  revealed: boolean;
  graded: boolean;
  onGrade: (correct: boolean) => void;
}

/**
 * DragAndDrop sin posiciones (Drag): no se puede validar automáticamente,
 * así que se muestra la imagen de respuesta y el usuario se autoevalúa.
 */
export default function DragAndDropManual({ pregunta, revealed, graded, onGrade }: Props) {
  const parts = useMemo(() => parseTemplate(pregunta.DragAndDrop), [pregunta.DragAndDrop]);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [hovered, setHovered] = useState<string | null>(null);

  function handleDrop(num: string, e: DragEvent) {
    e.preventDefault();
    setHovered(null);
    const text = e.dataTransfer.getData("text/plain");
    if (text) setPlaced((prev) => ({ ...prev, [num]: text }));
  }

  return (
    <div className={cardClass}>
      <div className="flex flex-col gap-5 md:flex-row">
        <div className="w-full shrink-0 md:w-56">
          <div className={sectionTitleClass}>Opciones</div>
          {pregunta.Respuestas.map((r) => (
            <div
              key={r.Id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/plain", r.Respuesta)}
              className="mb-2 cursor-grab select-none rounded-lg border-[1.5px] border-primary/40 bg-primary/10 px-3 py-2 text-[13px] font-medium text-primary transition-transform active:scale-[1.02] active:cursor-grabbing"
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
                  e.preventDefault();
                  setHovered(part.num);
                }}
                onDragLeave={() => setHovered((h) => (h === part.num ? null : h))}
                onDrop={(e) => handleDrop(part.num, e)}
                className={`mx-1 inline-flex min-h-8.5 min-w-35 items-center justify-center rounded-lg border-2 border-dashed px-2 align-middle text-[13px] font-medium text-primary transition-colors ${hovered === part.num ? "border-primary bg-primary/15" : "border-primary/50 bg-primary/5"}`}
              >
                {placed[part.num] ?? ""}
              </span>
            ),
          )}
        </div>
      </div>
      {revealed && (
        <>
          <CorrectAnswerImage id={pregunta.id} className="mt-6" />
          {!graded && (
            <div className="mt-4 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => onGrade(true)}
                className="rounded-lg bg-surface-alt px-4 py-2.5 text-sm font-semibold text-foreground/80 transition-colors hover:bg-border"
              >
                Estuvo bien
              </button>
              <button
                type="button"
                onClick={() => onGrade(false)}
                className="rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-600"
              >
                Marcar como error
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
