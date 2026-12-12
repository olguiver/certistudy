import { forwardRef, useImperativeHandle, useState } from "react";
import { useStudyContext } from "../../context/StudyContext";
import type { Pregunta } from "../../types";
import {
  cardClass,
  optionClass,
  optionCorrectClass,
  optionHoverClass,
  optionWrongClass,
  sectionTitleClass,
  Translation,
  type AnswerHandle,
} from "./shared";

/** Tipo "Normal": una sola respuesta correcta (radio). */
const SingleChoice = forwardRef<AnswerHandle, { pregunta: Pregunta }>(function SingleChoice(
  { pregunta },
  ref,
) {
  const { idiomaEsp } = useStudyContext();
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  useImperativeHandle(ref, () => ({
    checkAnswer: () => {
      setChecked(true);
      return selected !== null && pregunta.Respuestas[selected]?.Correcto === true;
    },
  }));

  return (
    <div className={cardClass}>
      <div className={sectionTitleClass}>Elige la respuesta correcta</div>
      {pregunta.Respuestas.map((r, i) => {
        const isSelected = selected === i;
        const state = checked && r.Correcto ? optionCorrectClass : checked && isSelected ? optionWrongClass : "";
        return (
          <label
            key={r.Id}
            className={`${optionClass} ${idiomaEsp ? "items-center" : "items-start"} ${state || (checked ? "" : optionHoverClass)} ${checked ? "" : "cursor-pointer"}`}
          >
            <input
              type="radio"
              name={`pregunta-${pregunta.id}`}
              className={`${idiomaEsp ? "" : "mt-0.5"} shrink-0 accent-primary`}
              disabled={checked}
              checked={isSelected}
              onChange={() => setSelected(i)}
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

export default SingleChoice;
