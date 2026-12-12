import { ProjectStatus } from "@/lib/types";

const STATUS_STYLES: Record<ProjectStatus, string> = {
  Draft: "bg-slate-100 text-slate-700 border-slate-200",
  Sent: "bg-sky-50 text-sky-700 border-sky-200",
  Revisi: "bg-amber-50 text-amber-700 border-amber-200",
  Approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "DP 50%": "bg-indigo-50 text-indigo-700 border-indigo-200",
  Lunas: "bg-green-100 text-green-800 border-green-300",
};

export function StatusBadge({ status }: { status: ProjectStatus | string }) {
  const cls = STATUS_STYLES[status as ProjectStatus] || STATUS_STYLES.Draft;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {status}
    </span>
  );
}
