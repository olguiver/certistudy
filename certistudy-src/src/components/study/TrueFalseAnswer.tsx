import { forwardRef, useImperativeHandle, useState } from "react";
import { useStudyContext } from "../../context/StudyContext";
import type { Pregunta } from "../../types";
import {
  cardClass,
  CorrectAnswerImage,
  sectionTitleClass,
  Translation,
  type AnswerHandle,
} from "./shared";

const thClass =
  "min-w-5.5 border-b-2 border-border pb-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-foreground/40";

/** Tipo "3TrueFalse": tabla de afirmaciones con Sí / No. */
const TrueFalseAnswer = forwardRef<AnswerHandle, { pregunta: Pregunta }>(function TrueFalseAnswer(
  { pregunta },
  ref,
) {
  const { idiomaEsp } = useStudyContext();
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);

  // Nota: igual que la versión original, las filas sin contestar no cuentan como error.
  useImperativeHandle(ref, () => ({
    checkAnswer: () => {
      setChecked(true);
      return pregunta.Respuestas.every(
        (r, i) => answers[i] === undefined || answers[i] === String(r.Correcto),
      );
    },
  }));

  return (
    <div className={cardClass}>
      <div className={sectionTitleClass}>Selecciona Sí o No para cada afirmación</div>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="border-b-2 border-border pb-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-foreground/40">
                Afirmación
              </th>
              <th className={thClass}>Sí</th>
              <th className={thClass}>No</th>
            </tr>
          </thead>
          <tbody>
            {pregunta.Respuestas.map((r, i) => {
              const correctValue = String(r.Correcto);
              return (
                <tr key={r.Id}>
                  <td className="border-b border-border/60 py-3 pr-3 text-sm text-foreground/85">
                    {r.Respuesta}
                    <Translation show={idiomaEsp} text={r.RespuestaEsp} />
                  </td>
                  {["true", "false"].map((value) => (
                    <td key={value} className="border-b border-border/60 py-3 text-center">
                      <input
                        type="radio"
                        name={`tf-${pregunta.id}-${i}`}
                        disabled={checked}
                        checked={answers[i] === value}
                        onChange={() => setAnswers((prev) => ({ ...prev, [i]: value }))}
                        className={`h-4 w-4 ${checked && correctValue === value ? "accent-success ring-2 ring-success ring-offset-1" : "accent-primary"}`}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {checked && <CorrectAnswerImage id={pregunta.id} />}
    </div>
  );
});

export default TrueFalseAnswer;
