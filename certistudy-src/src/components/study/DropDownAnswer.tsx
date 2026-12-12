import { forwardRef, useImperativeHandle, useMemo, useState } from "react";
import { nl2br, parseTemplate } from "../../lib/content";
import type { Pregunta, Respuesta } from "../../types";
import { cardClass, CorrectAnswerImage, type AnswerHandle } from "./shared";

/** Tipo "DropDown": oración con huecos {{dropN}} que se llenan con un <select>. */
const DropDownAnswer = forwardRef<AnswerHandle, { pregunta: Pregunta }>(function DropDownAnswer(
  { pregunta },
  ref,
) {
  const parts = useMemo(() => parseTemplate(pregunta.DropDown), [pregunta.DropDown]);

  // Hueco → respuestas cuyo grupo (DropDown) coincide con el número del hueco.
  const optionsByField = useMemo(() => {
    const map = new Map<string, Respuesta[]>();
    parts.forEach((part) => {
      if (part.type === "field" && !map.has(part.num)) {
        map.set(
          part.num,
          pregunta.Respuestas.filter((r) => String(r.DropDown) === part.num),
        );
      }
    });
    return map;
  }, [parts, pregunta.Respuestas]);

  const [selection, setSelection] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    optionsByField.forEach((options, num) => {
      initial[num] = options[0] ? String(options[0].Id) : "";
    });
    return initial;
  });
  const [checked, setChecked] = useState(false);

  useImperativeHandle(ref, () => ({
    checkAnswer: () => {
      setChecked(true);
      return Array.from(optionsByField.entries()).every(
        ([num, options]) => options.find((r) => String(r.Id) === selection[num])?.Correcto === true,
      );
    },
  }));

  return (
    <div className={cardClass}>
      <p className="text-[15px] leading-relaxed text-foreground/90">
        {parts.map((part, i) =>
          part.type === "text" ? (
            <span key={i} dangerouslySetInnerHTML={{ __html: nl2br(part.value) }} />
          ) : (
            <select
              key={i}
              disabled={checked}
              value={selection[part.num] ?? ""}
              onChange={(e) => setSelection((prev) => ({ ...prev, [part.num]: e.target.value }))}
              className="mx-1 inline-block rounded-lg border-2 border-primary bg-primary/10 px-2.5 py-1 text-sm font-medium text-primary outline-none disabled:opacity-70"
            >
              {(optionsByField.get(part.num) ?? []).map((r) => (
                <option key={r.Id} value={String(r.Id)}>
                  {r.Respuesta}
                </option>
              ))}
            </select>
          ),
        )}
      </p>
      {checked && <CorrectAnswerImage id={pregunta.id} />}
    </div>
  );
});

export default DropDownAnswer;
