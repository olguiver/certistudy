export type Section = "DASHBOARD" | "STUDY" | "PROGRESS";
export type Theme = "dark" | "light";

export type TipoPregunta =
  | "Normal"
  | "Multiple"
  | "DropDown"
  | "DragAndDrop"
  | "3TrueFalse";

export interface Respuesta {
  Id: number;
  Respuesta: string;
  RespuestaEsp?: string;
  /** Grupo del desplegable ({{dropN}}) al que pertenece la respuesta. */
  DropDown?: string;
  /** Posición(es) {{dragN}} donde es válida, separadas por coma (ej: "2,3"). */
  Drag?: string | null;
  Correcto: boolean;
}

export interface Pregunta {
  id: number;
  TipoPregunta: TipoPregunta | string;
  Pregunta: string;
  PreguntaEsp?: string;
  UrlOrigen?: string;
  DragAndDrop: string;
  DropDown: string;
  Respuestas: Respuesta[];
  /** "No mostrar": excluida del estudio y del dashboard. */
  Oculta: boolean;
}

export interface QuestionsBank {
  certification: string | null;
  preguntas: Pregunta[];
}

export interface RespuestaInput {
  Respuesta: string;
  RespuestaEsp: string;
  DropDown: string;
  Drag?: string;
  Correcto: boolean;
}

export interface PreguntaInput {
  TipoPregunta: string;
  Pregunta: string;
  PreguntaEsp: string;
  UrlOrigen: string;
  DragAndDrop: string;
  DropDown: string;
  Respuestas: RespuestaInput[];
}

export interface QuestionStat {
  right: number;
  wrong: number;
}

export interface StudySessionDay {
  date: string;
  correct: number;
  total: number;
}

export interface StudyState {
  history: Record<string, QuestionStat>;
  streak: { count: number; lastDate: string | null };
  goal: { date: string | null; answered: number; target: number };
  sessions: StudySessionDay[];
}

export interface AppConfig {
  theme: Theme;
  updatedAt?: string | null;
}

export type StudyMode = "practicar" | "simulacion" | "errores" | "dificiles";

export interface AnswerRecord {
  id: string;
  tipo: string;
}

export interface StudySession {
  mode: StudyMode;
  queue: Pregunta[];
  qIndex: number;
  aciertos: AnswerRecord[];
  errores: AnswerRecord[];
  flagged: Set<string>;
  phase: "question" | "summary";
}

export type ToastKind = "success" | "error" | "warn";

export interface Toast {
  message: string;
  kind: ToastKind;
}
