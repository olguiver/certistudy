import type { Pregunta, QuestionStat } from "../types";

const TIPO_LABELS: Record<string, string> = {
  Normal: "Opción única",
  Multiple: "Opción múltiple",
  DropDown: "Selección desplegable",
  DragAndDrop: "Arrastrar y soltar",
  "3TrueFalse": "Verdadero / Falso",
};

export const TIPOS = ["Normal", "Multiple", "DropDown", "DragAndDrop", "3TrueFalse"];

export function tipoLabel(tipo: string) {
  return TIPO_LABELS[tipo] ?? tipo;
}

export type DifficultyLevel = "new" | "easy" | "mid" | "hard";

export function difficultyOf(
  id: number | string,
  history: Record<string, QuestionStat>,
): { label: string; level: DifficultyLevel } {
  const h = history[String(id)];
  if (!h || h.right + h.wrong < 2) return { label: "Nueva", level: "new" };
  const ratio = h.right / (h.right + h.wrong);
  if (ratio >= 0.8) return { label: "Fácil para ti", level: "easy" };
  if (ratio >= 0.5) return { label: "Media", level: "mid" };
  return { label: "Difícil", level: "hard" };
}

export interface TypeStats {
  type: string;
  total: number;
  answered: number;
  correct: number;
}

/** Estadísticas por tipo de pregunta, ordenadas por cantidad. */
export function statsByType(
  preguntas: Pregunta[],
  history: Record<string, QuestionStat>,
): TypeStats[] {
  const byType: Record<string, TypeStats> = {};
  preguntas.forEach((p) => {
    const t = p.TipoPregunta;
    if (!byType[t]) byType[t] = { type: t, total: 0, answered: 0, correct: 0 };
    const s = byType[t];
    s.total++;
    const h = history[String(p.id)];
    if (h && h.right + h.wrong > 0) {
      s.answered++;
      if (h.right > h.wrong) s.correct++;
    }
  });
  return Object.values(byType).sort((a, b) => b.total - a.total);
}

export function overallStats(
  preguntas: Pregunta[],
  history: Record<string, QuestionStat>,
) {
  const total = preguntas.length;
  let answered = 0;
  let correct = 0;
  let wrongEver = 0;
  preguntas.forEach((p) => {
    const h = history[String(p.id)];
    if (h && h.right + h.wrong > 0) {
      answered++;
      if (h.right > h.wrong) correct++;
    }
    if (h && h.wrong > 0) wrongEver++;
  });
  const pct = answered === 0 ? 0 : Math.round((correct / answered) * 100);
  return { total, answered, correct, wrongEver, pct };
}

/** "2, 3" → ["2", "3"] (ignora lo que no sea número). */
export function parseDragPositions(drag: string | null | undefined): string[] {
  if (!drag) return [];
  return drag
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "" && /^\d+$/.test(s));
}

/** Un DragAndDrop se autocalifica si al menos una respuesta tiene posición. */
export function isAutoGradedDrag(p: Pregunta) {
  return (
    p.TipoPregunta === "DragAndDrop" &&
    p.Respuestas.some((r) => parseDragPositions(r.Drag).length > 0)
  );
}

/** Posición → ids de respuesta válidos en esa posición. */
export function dragSolution(p: Pregunta) {
  const map = new Map<string, Set<number>>();
  p.Respuestas.forEach((r) => {
    parseDragPositions(r.Drag).forEach((pos) => {
      if (!map.has(pos)) map.set(pos, new Set());
      map.get(pos)!.add(r.Id);
    });
  });
  return map;
}

/** Fisher–Yates. */
export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
