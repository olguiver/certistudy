import { forwardRef, useImperativeHandle, useState } from "react";
import { dragSolution } from "../../lib/questions";
import type { Pregunta } from "../../types";
import DragDropBoard from "./DragDropBoard";
import { cardClass, CorrectAnswerImage, type AnswerHandle } from "./shared";

/**
 * DragAndDrop autocalificado: al menos una respuesta tiene posición (Drag),
 * así que se valida qué respuesta quedó en cada hueco {{dragN}}.
 */
const DragAndDropAuto = forwardRef<AnswerHandle, { pregunta: Pregunta }>(function DragAndDropAuto(
  { pregunta },
  ref,
) {
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);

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
        disabled={checked}
      />
      {checked && <CorrectAnswerImage id={pregunta.id} className="mt-6" />}
    </div>
  );
});

export default DragAndDropAuto;
