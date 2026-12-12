import type {
  AppConfig,
  PreguntaInput,
  QuestionsBank,
  StudyState,
  Theme,
} from "../types";

/**
 * Llama a un comando del servidor local (POST /api/<comando>).
 * Si falla, rechaza con el mensaje de error como texto (igual que hacía Tauri).
 */
async function call<T>(command: string, args: Record<string, unknown> = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${command}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
  } catch {
    throw "No se pudo conectar con el servidor de CertiStudy. ¿Está ejecutándose npm run dev?";
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw body.error ?? `Error ${res.status}`;
  return body.result as T;
}

// ── Configuración ──
export async function getConfig(): Promise<AppConfig> {
  return call("get_config");
}

export async function setTheme(theme: Theme): Promise<AppConfig> {
  return call("set_theme", { theme });
}

// ── Imágenes ──
export async function getImagesDir(): Promise<string> {
  return call("get_images_dir");
}

// ── Banco de preguntas ──
export async function getQuestionsBank(): Promise<QuestionsBank> {
  return call("get_questions_bank");
}

export async function createQuestion(input: PreguntaInput) {
  return call("create_question", { input });
}

export async function updateQuestion(id: number, input: PreguntaInput) {
  return call("update_question", { id, input });
}

export async function deleteQuestion(id: number) {
  return call("delete_question", { id });
}

export async function setQuestionOculta(id: number, oculta: boolean) {
  return call("set_question_oculta", { id, oculta });
}

/** Reemplaza el banco con el contenido de un archivo JSON. */
export async function importQuestions(content: string): Promise<QuestionsBank> {
  return call("import_questions", { content });
}

/** Devuelve el banco completo como texto JSON. */
export async function exportQuestions(): Promise<string> {
  return call("export_questions");
}

export async function addQuestionsJson(content: string): Promise<QuestionsBank> {
  return call("add_questions_json", { content });
}

// ── Progreso de estudio ──
export async function getStudyState(): Promise<StudyState> {
  return call("get_study_state");
}

export async function recordAnswer(
  questionId: string | number,
  correct: boolean,
): Promise<StudyState> {
  return call("record_answer", { questionId: Number(questionId), correct });
}

export async function resetStudyProgress(): Promise<StudyState> {
  return call("reset_study_progress");
}
