import { forwardRef, useImperativeHandle, useState } from "react";
import { useStudyContext } from "../../context/StudyContext";
import type { Pregunta } from "../../types";
import {
  cardClass,
  optionClass,
  optionCorrectClass,
  optionHoverClass,
  sectionTitleClass,
  Translation,
  type AnswerHandle,
} from "./shared";

/** Tipo "Multiple": varias respuestas correctas (checkbox). */
const MultipleChoice = forwardRef<AnswerHandle, { pregunta: Pregunta }>(function MultipleChoice(
  { pregunta },
  ref,
) {
  const { idiomaEsp } = useStudyContext();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);

  // Nota: igual que en la versión original, sólo verifica que se marcaron
  // todas las correctas (marcar de más no se penaliza).
  useImperativeHandle(ref, () => ({
    checkAnswer: () => {
      setChecked(true);
      return pregunta.Respuestas.every((r, i) => !r.Correcto || selected.has(i));
    },
  }));

  function toggle(index: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return (
    <div className={cardClass}>
      <div className={sectionTitleClass}>Selecciona todas las respuestas correctas</div>
      {pregunta.Respuestas.map((r, i) => {
        const state = checked && r.Correcto ? optionCorrectClass : "";
        return (
          <label
            key={r.Id}
            className={`${optionClass} ${idiomaEsp ? "items-center" : "items-start"} ${state || (checked ? "" : optionHoverClass)}`}
          >
            <input
              type="checkbox"
              className={`${idiomaEsp ? "" : "mt-0.5"} h-4 w-4 shrink-0 accent-primary`}
              disabled={checked}
              checked={selected.has(i)}
              onChange={() => toggle(i)}
            />
            <div>
              {r.Respuesta}
              <Translation show={idiomaEsp} text={r.RespuestaEsp} />
            </div>
          </label>
        );
      })}
    </div>
  );
});

export default MultipleChoice;
