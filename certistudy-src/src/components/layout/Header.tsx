import { Settings } from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { useStudyContext } from "../../context/StudyContext";

export default function Header() {
  const { openConfigModal } = useAppContext();
  const { certification } = useStudyContext();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2.5">
        <img src="/favicon.png" alt="CertiStudy" className="h-9 w-9 rounded-lg object-contain" />
        <div className="leading-tight">
          <h1 className="font-display text-lg font-bold tracking-tight text-foreground">
            CertiStudy{" "}
            {certification && <span className="text-foreground/40">- {certification}</span>}
          </h1>
        </div>
      </div>
      <button
        type="button"
        onClick={openConfigModal}
        className="flex items-center gap-2 rounded-lg border border-border bg-surface-alt px-3 py-2 text-sm font-medium text-foreground/90 transition-colors hover:border-primary/50 hover:text-foreground"
      >
        <Settings size={16} className="text-primary" />
        <span className="hidden sm:inline">Configuración</span>
      </button>
    </header>
  );
}
