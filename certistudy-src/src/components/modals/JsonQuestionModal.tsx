import { useRef, useState, type ChangeEvent } from "react";
import { Download, FileUp, X } from "lucide-react";
import { useStudyContext } from "../../context/StudyContext";
import { downloadTextFile } from "../../lib/files";

const EXAMPLE_QUESTION = {
  TipoPregunta: "DropDown",
  Pregunta:
    "To complete the sentence, select the appropriate option in the answer area.\nHot Area:\nDescriptive analytics tells you <drop>\n{{img1}}",
  PreguntaEsp:
    "Para completar la oración, seleccione la opción adecuada en el área de respuesta.\nÁrea interactiva:\nEl análisis descriptivo te lo dice --DropDown--",
  UrlOrigen: "https://www.examtopics.com/exams/microsoft/dp-900/view/",
  DragAndDrop: "",
  DropDown: "Descriptive analytics tells you {{drop1}}",
  Respuestas: [
    {
      Id: 1,
      Respuesta: "what is most likely to occur in the future.",
      RespuestaEsp: "¿Qué es lo más probable que ocurra en el futuro?",
      DropDown: "1",
      Correcto: false,
    },
    {
      Id: 2,
      Respuesta: "what occurred in the past.",
      RespuestaEsp: "¿Qué ocurrió en el pasado?",
      DropDown: "1",
      Correcto: true,
    },
    {
      Id: 3,
      Respuesta: "which actions you can perform to affect outcomes.",
      RespuestaEsp: "¿Qué acciones puedes realizar para influir en los resultados?",
      DropDown: "1",
      Correcto: false,
    },
    {
      Id: 4,
      Respuesta: "why something occurred in the past.",
      RespuestaEsp: "¿Por qué ocurrió algo en el pasado?",
      DropDown: "1",
      Correcto: false,
    },
  ],
  id: 1,
};

/** Agregar una o varias preguntas pegando o cargando JSON. */
export default function JsonQuestionModal({ onClose }: { onClose: () => void }) {
  const { addQuestionsFromJson } = useStudyContext();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setText(String(reader.result ?? ""));
      setError(null);
    };
    reader.onerror = () => setError("No se pudo leer el archivo seleccionado.");
    reader.readAsText(file);
  }

  function downloadExample() {
    downloadTextFile(JSON.stringify(EXAMPLE_QUESTION, null, 2), "pregunta-ejemplo.json", "application/json");
  }

  async function handleAdd() {
    setError(null);
    const content = text.trim();
    if (!content) {
      setError("Pega o carga el JSON de la pregunta primero.");
      return;
    }
    try {
      JSON.parse(content);
    } catch (err) {
      setError(`JSON inválido: ${err instanceof Error ? err.message : String(err)}`);
      return;
    }
    setAdding(true);
    try {
      await addQuestionsFromJson(content);
      onClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setAdding(false);
    }
  }

  const secondaryButton =
    "flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground/75 transition-colors hover:bg-surface-alt";

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-2xl flex-col rounded-xl border border-border bg-surface shadow-2xl shadow-black/50">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-display text-base font-bold text-foreground">Agregar pregunta por JSON</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-foreground/50 transition-colors hover:bg-surface-alt hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFile}
              className="hidden"
            />
            <button type="button" onClick={() => fileInputRef.current?.click()} className={secondaryButton}>
              <FileUp size={14} /> Seleccionar archivo JSON
            </button>
            <button type="button" onClick={downloadExample} className={secondaryButton}>
              <Download size={14} /> Descargar ejemplo de JSON
            </button>
          </div>
          <p className="text-[11px] leading-snug text-foreground/40">
            Pega el JSON de una pregunta (o un arreglo <code>[...]</code> de varias) con el mismo
            formato que exporta CertiStudy. Los campos <code>id</code>/<code>Id</code> se ignoran — se
            asignan automáticamente al agregarla.
          </p>
          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-400">
              {error}
            </div>
          )}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Pega aquí el JSON de la pregunta..."
            spellCheck={false}
            className="min-h-80 flex-1 resize-none rounded-lg border-[1.5px] border-border bg-background px-3.5 py-3 font-mono text-[12.5px] leading-relaxed text-foreground outline-none transition-colors focus:border-primary"
          />
        </div>

        <div className="flex justify-end gap-2.5 border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground/70 transition-colors hover:bg-surface-alt"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleAdd()}
            disabled={adding}
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            {adding ? "Agregando…" : "Agregar"}
          </button>
        </div>
      </div>
    </div>
  );
}
