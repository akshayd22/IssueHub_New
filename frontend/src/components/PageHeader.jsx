import React from "react";

export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-800/70 bg-slate-900/80 p-6 shadow-sm md:flex-row md:items-center md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400 sm:text-base">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
