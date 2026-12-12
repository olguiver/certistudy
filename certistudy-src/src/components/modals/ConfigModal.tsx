import { useState } from "react";
import { Download, ListChecks, Moon, Sun, Upload, X, type LucideIcon } from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { useStudyContext } from "../../context/StudyContext";
import QuestionsEditor from "./QuestionsEditor";

export default function ConfigModal() {
  const { isConfigModalOpen, closeConfigModal, theme, toggleTheme } = useAppContext();
  const { hasQuestions, importFromDialog, exportFromDialog } = useStudyContext();
  const [editorOpen, setEditorOpen] = useState(false);

  if (!isConfigModalOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
        onClick={closeConfigModal}
      >
        <div
          className="w-full max-w-md rounded-xl border border-border bg-surface shadow-2xl shadow-black/50"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-display text-base font-bold text-foreground">Configuración</h2>
            <button
              type="button"
              onClick={closeConfigModal}
              className="rounded-md p-1 text-foreground/50 transition-colors hover:bg-surface-alt hover:text-foreground"
            >
              <X size={18} />
            </button>
          </div>
          <div className="space-y-4 px-5 py-5">
            <div className="flex items-center justify-between rounded-lg bg-surface-alt px-4 py-3">
              <div className="flex items-center gap-2.5">
                {theme === "dark" ? (
                  <Moon size={16} className="text-warning" />
                ) : (
                  <Sun size={16} className="text-warning" />
                )}
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Tema {theme === "dark" ? "oscuro" : "claro"}
                  </p>
                  <p className="text-[11px] text-foreground/40">Se guarda automáticamente</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={theme === "light"}
                onClick={toggleTheme}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0 transition-colors ${theme === "light" ? "bg-primary" : "bg-border"}`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${theme === "light" ? "translate-x-[20px]" : "translate-x-0"}`}
                />
              </button>
            </div>

            <div className="space-y-1.5 rounded-lg bg-surface-alt px-2 py-2">
              <ConfigAction icon={Upload} label="Importar preguntas" onClick={() => void importFromDialog()} />
              <ConfigAction
                icon={Download}
                label="Exportar preguntas"
                disabled={!hasQuestions}
                onClick={() => void exportFromDialog()}
              />
              <ConfigAction icon={ListChecks} label="Edición de preguntas" onClick={() => setEditorOpen(true)} />
            </div>
          </div>
        </div>
      </div>
      {editorOpen && <QuestionsEditor onClose={() => setEditorOpen(false)} />}
    </>
  );
}

function ConfigAction({
  icon: Icon,
  label,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon size={16} className="shrink-0 text-primary" />
      {label}
    </button>
  );
}
