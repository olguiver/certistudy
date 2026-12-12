import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { useStudyContext } from "../../context/StudyContext";
import { isAutoGradedDrag, shuffle } from "../../lib/questions";
import type { Pregunta } from "../../types";
import type { AnswerHandle } from "./shared";
import SingleChoice from "./SingleChoice";
import MultipleChoice from "./MultipleChoice";
import DropDownAnswer from "./DropDownAnswer";
import TrueFalseAnswer from "./TrueFalseAnswer";
import DragAndDropAuto from "./DragAndDropAuto";
import DragAndDropManual from "./DragAndDropManual";

export interface AnswerAreaHandle {
  runPrimaryAction: () => void;
}

const AnswerByType = forwardRef<AnswerHandle, { pregunta: Pregunta }>(function AnswerByType(
  { pregunta },
  ref,
) {
  switch (pregunta.TipoPregunta) {
    case "Normal":
      return <SingleChoice ref={ref} pregunta={pregunta} />;
    case "Multiple":
      return <MultipleChoice ref={ref} pregunta={pregunta} />;
    case "DropDown":
      return <DropDownAnswer ref={ref} pregunta={pregunta} />;
    case "3TrueFalse":
      return <TrueFalseAnswer ref={ref} pregunta={pregunta} />;
    default:
      return null;
  }
});

/**
 * Área de respuesta de la pregunta actual. Se monta con key = id, así que
 * el orden aleatorio de las respuestas se fija una vez por pregunta.
 */
const AnswerArea = forwardRef<AnswerAreaHandle, { pregunta: Pregunta }>(function AnswerArea(
  { pregunta },
  ref,
) {
  const { submitAnswer, lastResult, shuffleAnswers } = useStudyContext();
  const answerRef = useRef<AnswerHandle>(null);
  const [revealed, setRevealed] = useState(false);
  const [shown] = useState(() =>
    shuffleAnswers ? { ...pregunta, Respuestas: shuffle(pregunta.Respuestas) } : pregunta,
  );
  const manualDrag = shown.TipoPregunta === "DragAndDrop" && !isAutoGradedDrag(shown);

  useImperativeHandle(ref, () => ({
    runPrimaryAction: () => {
      if (lastResult) return;
      if (manualDrag) {
        setRevealed(true);
        return;
      }
      submitAnswer(answerRef.current?.checkAnswer() ?? false);
    },
  }));

  if (manualDrag) {
    return (
      <DragAndDropManual
        pregunta={shown}
        revealed={revealed}
        graded={lastResult !== null}
        onGrade={submitAnswer}
      />
    );
  }
  if (shown.TipoPregunta === "DragAndDrop") {
    return <DragAndDropAuto ref={answerRef} pregunta={shown} />;
  }
  return <AnswerByType ref={answerRef} pregunta={shown} />;
});

export default AnswerArea;
