import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { getConfig, setTheme as saveTheme } from "../lib/api";
import type { Section, Theme } from "../types";

interface AppContextValue {
  activeSection: Section;
  setActiveSection: (section: Section) => void;
  isConfigModalOpen: boolean;
  openConfigModal: () => void;
  closeConfigModal: () => void;
  theme: Theme;
  toggleTheme: () => void;
  mainScrollRef: RefObject<HTMLElement | null>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [activeSection, setActiveSection] = useState<Section>("DASHBOARD");
  const [isConfigModalOpen, setConfigModalOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("dark");
  const mainScrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;
    getConfig().then((config) => {
      if (!cancelled) setTheme(config.theme);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      saveTheme(next).catch((err) => {
        console.error("No se pudo guardar el tema:", err);
      });
      return next;
    });
  }, []);

  const openConfigModal = useCallback(() => setConfigModalOpen(true), []);
  const closeConfigModal = useCallback(() => setConfigModalOpen(false), []);

  const value = useMemo(
    () => ({
      activeSection,
      setActiveSection,
      isConfigModalOpen,
      openConfigModal,
      closeConfigModal,
      theme,
      toggleTheme,
      mainScrollRef,
    }),
    [activeSection, isConfigModalOpen, theme, toggleTheme],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext debe usarse dentro de un <AppProvider>");
  return ctx;
}
