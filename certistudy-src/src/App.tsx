import { AppProvider, useAppContext } from "./context/AppContext";
import { StudyProvider, useStudyContext } from "./context/StudyContext";
import Header from "./components/layout/Header";
import Sidebar from "./components/layout/Sidebar";
import BottomNav from "./components/layout/BottomNav";
import ToastView from "./components/layout/Toast";
import ConfigModal from "./components/modals/ConfigModal";
import EmptyState from "./components/EmptyState";
import Dashboard from "./views/Dashboard";
import StudyView from "./views/StudyView";
import ProgressView from "./views/ProgressView";

function Layout() {
  const { activeSection, mainScrollRef } = useAppContext();
  const { bankLoading, hasQuestions } = useStudyContext();

  return (
    <div className="flex h-screen flex-col bg-background">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        {hasQuestions && <Sidebar />}
        <main ref={mainScrollRef} className="flex flex-1 flex-col overflow-y-auto pb-16 sm:pb-0">
          {!bankLoading && !hasQuestions && <EmptyState />}
          {hasQuestions && activeSection === "DASHBOARD" && <Dashboard />}
          {hasQuestions && activeSection === "STUDY" && <StudyView />}
          {hasQuestions && activeSection === "PROGRESS" && <ProgressView />}
        </main>
      </div>
      {hasQuestions && <BottomNav />}
      <ConfigModal />
      <ToastView />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <StudyProvider>
        <Layout />
      </StudyProvider>
    </AppProvider>
  );
}
