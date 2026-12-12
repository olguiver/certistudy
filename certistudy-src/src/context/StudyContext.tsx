import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as api from "../lib/api";
import { setImagesDir } from "../lib/content";
import { downloadTextFile, pickTextFile } from "../lib/files";
import { useAppContext } from "./AppContext";
import type {
  Pregunta,
  PreguntaInput,
  StudyMode,
  StudySession,
  StudyState,
  Toast,
  ToastKind,
} from "../types";

function emptyStudyState(): StudyState {
  return {
    history: {},
    streak: { count: 0, lastDate: null },
    goal: { date: null, answered: 0, target: 20 },
    sessions: [],
  };
}

interface StudyContextValue {
  preguntas: Pregunta[];
  visiblePreguntas: Pregunta[];
  hasQuestions: boolean;
  certification: string | null;
  bankLoading: boolean;
  studyState: StudyState;
  loading: boolean;
  idiomaEsp: boolean;
  setIdiomaEsp: (value: boolean) => void;
  shuffleAnswers: boolean;
  setShuffleAnswers: (value: boolean) => void;
  toast: Toast | null;
  session: StudySession | null;
  current: Pregunta | null;
  lastResult: { correct: boolean } | null;
  startMode: (mode: StudyMode, tipo?: string) => void;
  goNext: () => void;
  goPrev: () => void;
  jumpTo: (id: number) => boolean;
  randomize: () => void;
  personalize: (ids: string, quantity: number) => boolean;
  removeTipo: (tipo: string) => void;
  toggleFlag: () => void;
  submitAnswer: (correct: boolean) => void;
  resetProgress: () => Promise<void>;
  exportErrors: () => Promise<void>;
  backToDashboard: () => void;
  importFromDialog: () => Promise<void>;
  exportFromDialog: () => Promise<void>;
  createQuestion: (input: PreguntaInput) => Promise<void>;
  updateQuestion: (id: number, input: PreguntaInput) => Promise<void>;
  deleteQuestion: (id: number) => Promise<void>;
  setQuestionOculta: (id: number, oculta: boolean) => Promise<void>;
  addQuestionsFromJson: (content: string) => Promise<number>;
}

const StudyContext = createContext<StudyContextValue | undefined>(undefined);

export function StudyProvider({ children }: { children: ReactNode }) {
  const { setActiveSection } = useAppContext();

  const [preguntas, setPreguntas] = useState<Pregunta[]>([]);
  const visiblePreguntas = useMemo(() => preguntas.filter((p) => !p.Oculta), [preguntas]);
  const [certification, setCertification] = useState<string | null>(null);
  const [bankLoading, setBankLoading] = useState(true);
  const [studyState, setStudyState] = useState<StudyState>(emptyStudyState());
  const [loading, setLoading] = useState(true);
  const [idiomaEsp, setIdiomaEsp] = useState(false);
  const [shuffleAnswers, setShuffleAnswers] = useState(true);
  const [toast, setToast] = useState<Toast | null>(null);
  const [session, setSession] = useState<StudySession | null>(null);
  const [lastResult, setLastResult] = useState<{ correct: boolean } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    api
      .getStudyState()
      .then((state) => {
        if (!cancelled) setStudyState(state);
      })
      .catch((err) => console.error("No se pudo cargar el progreso de estudio:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.getQuestionsBank(), api.getImagesDir()])
      .then(([bank, imagesDir]) => {
        if (cancelled) return;
        setPreguntas(bank.preguntas);
        setCertification(bank.certification);
        setImagesDir(imagesDir);
      })
      .catch((err) => console.error("No se pudo cargar el banco de preguntas:", err))
      .finally(() => {
        if (!cancelled) setBankLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = useCallback((message: string, kind: ToastKind = "success") => {
    setToast({ message, kind });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), kind === "warn" ? 3500 : 2200);
  }, []);

  const reloadBank = useCallback(async () => {
    const bank = await api.getQuestionsBank();
    setPreguntas(bank.preguntas);
    setCertification(bank.certification);
    return bank;
  }, []);

  // Crea la sesión de estudio con la cola dada, empezando en qIndex.
  const openSession = useCallback(
    (mode: StudyMode, queue: Pregunta[], qIndex: number) => {
      setSession({
        mode,
        queue,
        qIndex,
        aciertos: [],
        errores: [],
        flagged: new Set(),
        phase: "question",
      });
      setLastResult(null);
      setActiveSection("STUDY");
    },
    [setActiveSection],
  );

  const startMode = useCallback(
    (mode: StudyMode, tipo?: string) => {
      let queue = visiblePreguntas;
      if (tipo) queue = queue.filter((p) => p.TipoPregunta === tipo);

      if (mode === "errores") {
        queue = queue.filter((p) => (studyState.history[String(p.id)]?.wrong ?? 0) > 0);
        if (queue.length === 0) {
          showToast("Aún no tienes errores registrados. ¡Buen trabajo!", "warn");
          return;
        }
      } else if (mode === "dificiles") {
        queue = queue.filter((p) => {
          const h = studyState.history[String(p.id)];
          if (!h || h.right + h.wrong < 2) return false;
          return h.right / (h.right + h.wrong) < 0.5;
        });
        if (queue.length === 0) {
          showToast("No hay preguntas difíciles detectadas todavía.", "warn");
          return;
        }
      }

      if (queue.length === 0) {
        showToast(
          'No hay preguntas disponibles para estudiar — revisa que no estén todas marcadas "No mostrar".',
          "warn",
        );
        return;
      }

      openSession(mode, queue, 0);
    },
    [visiblePreguntas, studyState.history, showToast, openSession],
  );

  // Enlace directo ?pregunta=N: una sola vez, cuando el banco ya cargó.
  const deepLinkDone = useRef(false);
  useEffect(() => {
    if (deepLinkDone.current || bankLoading) return;
    deepLinkDone.current = true;
    if (preguntas.length === 0) return;
    const url = new URL(window.location.href);
    const raw = url.searchParams.get("pregunta");
    if (raw === null) return;
    const id = Number(raw);
    const index = visiblePreguntas.findIndex((p) => Number(p.id) === id);
    if (index === -1) showToast(`La pregunta #${raw} no existe o está oculta.`, "warn");
    else openSession("practicar", visiblePreguntas, index);
    url.searchParams.delete("pregunta");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, [bankLoading, preguntas.length, visiblePreguntas, showToast, openSession]);

  const goNext = useCallback(() => {
    setLastResult(null);
    setSession(
      (s) =>
        s &&
        (s.qIndex < s.queue.length - 1
          ? { ...s, qIndex: s.qIndex + 1 }
          : { ...s, phase: "summary" }),
    );
  }, []);

  const goPrev = useCallback(() => {
    setLastResult(null);
    setSession((s) => (s && s.qIndex > 0 ? { ...s, qIndex: s.qIndex - 1 } : s));
  }, []);

  const jumpTo = useCallback(
    (id: number) => {
      if (!session) return false;
      const index = session.queue.findIndex((p) => Number(p.id) === id);
      if (index === -1) {
        showToast(`La pregunta #${id} no está en la lista actual.`, "warn");
        return false;
      }
      setLastResult(null);
      setSession((s) => s && { ...s, qIndex: index, phase: "question" });
      setActiveSection("STUDY");
      return true;
    },
    [session, showToast, setActiveSection],
  );

  const randomize = useCallback(() => {
    setLastResult(null);
    setSession((s) => {
      if (!s) return s;
      const queue = [...s.queue].sort(() => Math.random() - 0.5);
      return { ...s, queue, qIndex: 0, aciertos: [], errores: [] };
    });
  }, []);

  const personalize = useCallback(
    (ids: string, quantity: number) => {
      let queue: Pregunta[] = [];
      const trimmed = ids.trim();
      if (trimmed) {
        const wanted = trimmed
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        queue = visiblePreguntas.filter((p) => wanted.includes(String(p.id)));
      }
      if (!Number.isNaN(quantity) && quantity > 0) {
        const rest = visiblePreguntas
          .filter((p) => !queue.includes(p))
          .sort(() => Math.random() - 0.5);
        queue = queue.concat(rest.slice(0, Math.max(0, quantity - queue.length)));
      }
      if (queue.length === 0) {
        showToast("No se encontraron preguntas con esos parámetros.", "warn");
        return false;
      }
      setSession({
        mode: "simulacion",
        queue,
        qIndex: 0,
        aciertos: [],
        errores: [],
        flagged: new Set(),
        phase: "question",
      });
      setLastResult(null);
      setActiveSection("STUDY");
      return true;
    },
    [visiblePreguntas, showToast, setActiveSection],
  );

  const removeTipo = useCallback(
    (tipo: string) => {
      setLastResult(null);
      setSession((s) => {
        if (!s) return s;
        let queue = s.queue.filter((p) => p.TipoPregunta !== tipo);
        if (queue.length === 0) queue = visiblePreguntas;
        return { ...s, queue, qIndex: 0 };
      });
    },
    [visiblePreguntas],
  );

  const toggleFlag = useCallback(() => {
    setSession((s) => {
      if (!s) return s;
      const p = s.queue[s.qIndex];
      if (!p) return s;
      const id = String(p.id);
      const flagged = new Set(s.flagged);
      if (flagged.has(id)) flagged.delete(id);
      else flagged.add(id);
      return { ...s, flagged };
    });
  }, []);

  const submitAnswer = useCallback(
    (correct: boolean) => {
      if (!session || lastResult) return;
      const p = session.queue[session.qIndex];
      if (!p) return;
      const id = String(p.id);
      setSession((s) => {
        if (!s) return s;
        const record = { id, tipo: p.TipoPregunta };
        return correct
          ? { ...s, aciertos: [...s.aciertos, record] }
          : { ...s, errores: [...s.errores, record] };
      });
      showToast(correct ? "¡Correcto!" : "Incorrecto", correct ? "success" : "error");
      setLastResult({ correct });
      api
        .recordAnswer(id, correct)
        .then(setStudyState)
        .catch((err) => console.error("No se pudo guardar la respuesta:", err));
    },
    [session, lastResult, showToast],
  );

  const resetProgress = useCallback(async () => {
    const state = await api.resetStudyProgress();
    setStudyState(state);
    setSession(null);
    setLastResult(null);
    setActiveSection("DASHBOARD");
  }, [setActiveSection]);

  const exportErrors = useCallback(async () => {
    const ids = Object.keys(studyState.history)
      .filter((id) => studyState.history[id].wrong > 0)
      .join(", ");
    downloadTextFile(ids, "Errores.txt");
  }, [studyState.history]);

  const backToDashboard = useCallback(() => setActiveSection("DASHBOARD"), [setActiveSection]);

  const importFromDialog = useCallback(async () => {
    try {
      const content = await pickTextFile(".json,application/json");
      if (content === null) return;
      const bank = await api.importQuestions(content);
      setPreguntas(bank.preguntas);
      setCertification(bank.certification);
      setSession(null);
      setLastResult(null);
      showToast(
        `Se importaron ${bank.preguntas.length} preguntas de ${bank.certification ?? "la certificación"}.`,
        "success",
      );
      setActiveSection("DASHBOARD");
    } catch (err) {
      console.error("No se pudo importar el archivo:", err);
      showToast(String(err), "warn");
    }
  }, [showToast, setActiveSection]);

  const exportFromDialog = useCallback(async () => {
    if (preguntas.length === 0) {
      showToast("No hay preguntas para exportar.", "warn");
      return;
    }
    try {
      downloadTextFile(await api.exportQuestions(), "preguntas.json", "application/json");
      showToast("Preguntas exportadas correctamente.", "success");
    } catch (err) {
      console.error("No se pudo exportar el archivo:", err);
      showToast(String(err), "warn");
    }
  }, [preguntas.length, showToast]);

  const createQuestion = useCallback(
    async (input: PreguntaInput) => {
      await api.createQuestion(input);
      await reloadBank();
      setSession(null);
      showToast("Pregunta creada.", "success");
    },
    [reloadBank, showToast],
  );

  const updateQuestion = useCallback(
    async (id: number, input: PreguntaInput) => {
      await api.updateQuestion(id, input);
      await reloadBank();
      setSession(null);
      showToast("Pregunta actualizada.", "success");
    },
    [reloadBank, showToast],
  );

  const deleteQuestion = useCallback(
    async (id: number) => {
      await api.deleteQuestion(id);
      await reloadBank();
      setSession(null);
      showToast("Pregunta eliminada.", "success");
    },
    [reloadBank, showToast],
  );

  const setQuestionOculta = useCallback(
    async (id: number, oculta: boolean) => {
      await api.setQuestionOculta(id, oculta);
      await reloadBank();
      showToast(oculta ? "Pregunta ocultada del estudio." : "Pregunta vuelta a mostrar.", "success");
    },
    [reloadBank, showToast],
  );

  const addQuestionsFromJson = useCallback(
    async (content: string) => {
      const before = preguntas.length;
      const bank = await api.addQuestionsJson(content);
      setPreguntas(bank.preguntas);
      setCertification(bank.certification);
      setSession(null);
      const added = bank.preguntas.length - before;
      showToast(
        `Se agregó${added === 1 ? "" : "ron"} ${added} pregunta${added === 1 ? "" : "s"}.`,
        "success",
      );
      return added;
    },
    [preguntas.length, showToast],
  );

  const current = session ? (session.queue[session.qIndex] ?? null) : null;
  const hasQuestions = preguntas.length > 0;

  const value = useMemo(
    () => ({
      preguntas,
      visiblePreguntas,
      hasQuestions,
      certification,
      bankLoading,
      studyState,
      loading,
      idiomaEsp,
      setIdiomaEsp,
      shuffleAnswers,
      setShuffleAnswers,
      toast,
      session,
      current,
      lastResult,
      startMode,
      goNext,
      goPrev,
      jumpTo,
      randomize,
      personalize,
      removeTipo,
      toggleFlag,
      submitAnswer,
      resetProgress,
      exportErrors,
      backToDashboard,
      importFromDialog,
      exportFromDialog,
      createQuestion,
      updateQuestion,
      deleteQuestion,
      setQuestionOculta,
      addQuestionsFromJson,
    }),
    [
      preguntas,
      visiblePreguntas,
      hasQuestions,
      certification,
      bankLoading,
      studyState,
      loading,
      idiomaEsp,
      shuffleAnswers,
      toast,
      session,
      current,
      lastResult,
      startMode,
      goNext,
      goPrev,
      jumpTo,
      randomize,
      personalize,
      removeTipo,
      toggleFlag,
      submitAnswer,
      resetProgress,
      exportErrors,
      backToDashboard,
      importFromDialog,
      exportFromDialog,
      createQuestion,
      updateQuestion,
      deleteQuestion,
      setQuestionOculta,
      addQuestionsFromJson,
    ],
  );

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudyContext() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error("useStudyContext debe usarse dentro de un <StudyProvider>");
  return ctx;
}
