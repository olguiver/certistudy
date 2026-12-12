import { Check, TriangleAlert, X } from "lucide-react";
import { useStudyContext } from "../../context/StudyContext";

const STYLES = {
  success: "border-success/50 bg-success/10 text-success",
  error: "border-red-500/50 bg-red-500/10 text-red-400",
  warn: "border-warning/50 bg-warning/10 text-warning",
};

const ICONS = { success: Check, error: X, warn: TriangleAlert };

export default function Toast() {
  const { toast } = useStudyContext();
  if (!toast) return null;
  const Icon = ICONS[toast.kind];

  return (
    <div
      className={`fixed right-5 top-20 z-100 flex items-center gap-2.5 rounded-xl border-[1.5px] px-5 py-3.5 text-sm font-semibold shadow-2xl shadow-black/20 ${STYLES[toast.kind]}`}
    >
      <Icon size={16} />
      {toast.message}
    </div>
  );
}
