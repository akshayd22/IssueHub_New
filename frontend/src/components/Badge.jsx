import React from "react";

const styles = {
  open: "bg-emerald-500/10 text-emerald-200 border-emerald-500/30",
  in_progress: "bg-amber-500/10 text-amber-200 border-amber-500/30",
  resolved: "bg-blue-500/10 text-blue-200 border-blue-500/30",
  closed: "bg-slate-500/10 text-slate-300 border-slate-500/30",
  low: "bg-slate-500/10 text-slate-300 border-slate-500/30",
  medium: "bg-sky-500/10 text-sky-200 border-sky-500/30",
  high: "bg-orange-500/10 text-orange-200 border-orange-500/30",
  critical: "bg-red-500/10 text-red-200 border-red-500/30",
};

export default function Badge({ value }) {
  const key = value?.toLowerCase?.() || "default";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${
        styles[key] || "bg-slate-500/10 text-slate-300 border-slate-500/30"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {value?.replace("_", " ") || "N/A"}
    </span>
  );
}
