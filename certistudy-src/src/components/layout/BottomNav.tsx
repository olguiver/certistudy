import { BookOpen, ChartColumn, House } from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import type { Section } from "../../types";

const ITEMS: { id: Section; label: string; icon: typeof House }[] = [
  { id: "DASHBOARD", label: "Inicio", icon: House },
  { id: "STUDY", label: "Estudiar", icon: BookOpen },
  { id: "PROGRESS", label: "Progreso", icon: ChartColumn },
];

/** Navegación inferior para pantallas angostas (el sidebar se oculta). */
export default function BottomNav() {
  const { activeSection, setActiveSection } = useAppContext();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface/95 backdrop-blur sm:hidden">
      {ITEMS.map(({ id, label, icon: Icon }) => {
        const active = activeSection === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveSection(id)}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${active ? "text-primary" : "text-foreground/45"}`}
          >
            <Icon size={18} />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
