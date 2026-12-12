import { DatabaseZap, Upload } from "lucide-react";
import { useStudyContext } from "../context/StudyContext";

export default function EmptyState() {
  const { importFromDialog } = useStudyContext();

  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
        <DatabaseZap size={26} />
      </div>
      <h2 className="font-display text-xl font-bold text-foreground">No hay preguntas cargadas</h2>
      <p className="text-sm text-foreground/50">
        Importa un archivo JSON con tu banco de preguntas para empezar a estudiar. Puedes crearlo tú
        mismo o exportar uno desde otra instalación de CertiStudy.
      </p>
      <button
        type="button"
        onClick={() => void importFromDialog()}
        className="mt-2 flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-85"
      >
        <Upload size={16} /> Importar preguntas
      </button>
    </div>
  );
}
