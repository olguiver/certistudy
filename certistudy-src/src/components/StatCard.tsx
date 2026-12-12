export default function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 text-center">
      <div className="text-2xl font-extrabold text-foreground">{value}</div>
      <div className="mt-0.5 text-[11px] uppercase tracking-wide text-foreground/40">{label}</div>
    </div>
  );
}
