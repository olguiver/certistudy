import { useState, type FormEvent } from "react";
import {
  ChartColumn,
  ClipboardList,
  Download,
  House,
  ListFilter,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { useStudyContext } from "../../context/StudyContext";
import { tipoLabel } from "../../lib/questions";
import ConfirmDialog from "../modals/ConfirmDialog";
import PersonalizeModal from "../modals/PersonalizeModal";

export default function Sidebar() {
  const { activeSection, setActiveSection } = useAppContext();
  const {
    session,
    startMode,
    jumpTo,
    randomize,
    removeTipo,
    exportErrors,
    resetProgress,
    idiomaEsp,
    setIdiomaEsp,
    shuffleAnswers,
    setShuffleAnswers,
  } = useStudyContext();
  const [personalizeOpen, setPersonalizeOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [jumpValue, setJumpValue] = useState("");

  const sessionTipos = session ? [...new Set(session.queue.map((p) => p.TipoPregunta))] : [];

  function handleJump(e: FormEvent) {
    e.preventDefault();
    const id = parseInt(jumpValue, 10);
    if (!Number.isNaN(id) && jumpTo(id)) setJumpValue("");
  }

  return (
    <>
      <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface/60 py-4 sm:flex">
        <nav className="flex flex-col gap-1 px-3">
          <NavItem
            active={activeSection === "DASHBOARD"}
            onClick={() => setActiveSection("DASHBOARD")}
            icon={House}
            label="Inicio"
          />
          <div className="mt-2 mb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-foreground/35">
            Estudiar
          </div>
          <SubNavItem onClick={() => startMode("practicar")} label="Practicar" />
          <SubNavItem onClick={() => startMode("errores")} label="Repasar errores" />
          <SubNavItem onClick={() => startMode("dificiles")} label="Preguntas difíciles" />
          <NavItem
            active={activeSection === "STUDY" && session?.mode === "simulacion"}
            onClick={() => startMode("simulacion")}
            icon={ClipboardList}
            label="Simulación"
          />
          <NavItem
            active={activeSection === "PROGRESS"}
            onClick={() => setActiveSection("PROGRESS")}
            icon={ChartColumn}
            label="Mi progreso"
          />
        </nav>

        <div className="mt-4 px-3">
          <div className="mb-2 px-0 text-[10px] font-bold uppercase tracking-wider text-foreground/35">
            Herramientas
          </div>
          <form onSubmit={handleJump} className="relative mb-2">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foreground/35"
            />
            <input
              type="number"
              min={1}
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              placeholder="Ir a pregunta #..."
              className="w-full rounded-lg border border-border bg-surface-alt py-2 pl-8 pr-3 text-[13px] text-foreground outline-none transition-colors focus:border-primary"
            />
          </form>
          <ToolItem onClick={randomize} icon={Shuffle} label="Randomizar" />
          <ToolItem
            onClick={() => setPersonalizeOpen(true)}
            icon={SlidersHorizontal}
            label="Personalizar examen"
          />
          <ToolItem onClick={exportErrors} icon={Download} label="Exportar errores" />
          <label className="mb-2 flex items-center gap-2 rounded-lg px-2 py-2 text-[13px] font-medium text-foreground/75 hover:bg-surface-alt">
            <input
              type="checkbox"
              className="accent-primary"
              checked={shuffleAnswers}
              onChange={(e) => setShuffleAnswers(e.target.checked)}
            />
            🔀 Desordenar respuestas
          </label>
        </div>

        {session && sessionTipos.length > 0 && (
          <div className="mt-4 px-3">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground/35">
              <ListFilter size={12} /> Filtrar tipos (sesión actual)
            </div>
            {sessionTipos.map((tipo) => (
              <label
                key={tipo}
                className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-xs text-foreground/60 hover:bg-surface-alt"
              >
                <input
                  type="checkbox"
                  className="accent-primary"
                  onChange={(e) => e.target.checked && removeTipo(tipo)}
                />
                {tipoLabel(tipo)}
              </label>
            ))}
          </div>
        )}

        <div className="mt-auto border-t border-border px-3 pt-3">
          <label className="mb-2 flex items-center gap-2 rounded-lg px-2 py-2 text-[13px] font-medium text-foreground/75 hover:bg-surface-alt">
            <input
              type="checkbox"
              className="accent-primary"
              checked={idiomaEsp}
              onChange={(e) => setIdiomaEsp(e.target.checked)}
            />
            🇲🇽 Mostrar traducción
          </label>
          <ToolItem onClick={() => setConfirmReset(true)} icon={RotateCcw} label="Reiniciar progreso" />
        </div>
      </aside>

      {personalizeOpen && <PersonalizeModal onClose={() => setPersonalizeOpen(false)} />}
      {confirmReset && (
        <ConfirmDialog
          title="Reiniciar progreso"
          message="Esto borrará tu progreso guardado (historial, racha, objetivos) de la base de datos. ¿Continuar?"
          confirmLabel="Reiniciar"
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            setConfirmReset(false);
            resetProgress();
          }}
        />
      )}
    </>
  );
}

function NavItem({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${active ? "bg-primary/15 text-primary" : "text-foreground/60 hover:bg-surface-alt hover:text-foreground"}`}
    >
      <Icon size={17} strokeWidth={active ? 2.4 : 2} />
      {label}
    </button>
  );
}

function SubNavItem({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg px-3 py-2 pl-9 text-left text-[13px] font-medium text-foreground/55 transition-colors hover:bg-surface-alt hover:text-foreground"
    >
      {label}
    </button>
  );
}

function ToolItem({
  onClick,
  icon: Icon,
  label,
}: {
  onClick: () => void;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-foreground/60 transition-colors hover:bg-surface-alt hover:text-foreground"
    >
      <Icon size={17} />
      {label}
    </button>
  );
}
