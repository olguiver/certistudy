import { answerImageSrc } from "../../lib/content";

/** Lo que cada tipo de respuesta expone al botón "Comprobar respuesta". */
export interface AnswerHandle {
  checkAnswer: () => boolean;
}

export const cardClass = "rounded-2xl border border-border bg-surface p-6 md:p-7";
export const sectionTitleClass = "mb-4 text-xs font-bold uppercase tracking-wider text-foreground/40";
export const optionClass =
  "flex gap-3 rounded-xl border-[1.5px] border-border px-3.5 py-3 mb-2.5 text-sm text-foreground/85 transition-colors";
export const optionHoverClass = "cursor-pointer hover:border-primary/60 hover:bg-primary/5";
export const optionCorrectClass = "border-success/70 bg-success/10";
export const optionWrongClass = "border-red-500/70 bg-red-500/10";

/** Imagen imagenes/{id}r.png con la respuesta correcta. */
export function CorrectAnswerImage({ id, className = "mt-5" }: { id: number; className?: string }) {
  return (
    <div className={`${className} border-t border-border pt-5`}>
      <div className={sectionTitleClass}>Respuesta correcta</div>
      <img
        src={answerImageSrc(id)}
        alt="Respuesta correcta"
        loading="lazy"
        className="max-w-full rounded-lg border border-border"
      />
    </div>
  );
}

export function Translation({ show, text }: { show: boolean; text?: string }) {
  if (!show || !text) return null;
  return <div className="mt-1 text-xs text-foreground/45">{text}</div>;
}
