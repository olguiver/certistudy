import { useState } from "react";
import type { Pregunta } from "../../types";
import DragDropBoard from "./DragDropBoard";
import { cardClass, CorrectAnswerImage } from "./shared";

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
  const [placed, setPlaced] = useState<Record<string, number>>({});

  return (
    <div className={cardClass}>
      <DragDropBoard
        pregunta={pregunta}
        placed={placed}
        onPlace={(num, id) => setPlaced((prev) => ({ ...prev, [num]: id }))}
        onClear={(num) =>
          setPlaced((prev) => {
            const { [num]: _omit, ...rest } = prev;
            return rest;
          })
        }
        disabled={graded}
      />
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
