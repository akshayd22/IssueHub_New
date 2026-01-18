import React from "react";

export default function Textarea({ label, helper, error, className = "", ...props }) {
  return (
    <label className="block text-sm">
      {label && <span className="text-slate-300">{label}</span>}
      <textarea
        className={`mt-2 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm placeholder:text-slate-500 transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40 ${
          error ? "border-red-400" : "border-slate-800"
        } ${className}`}
        rows={4}
        {...props}
      />
      {(helper || error) && (
        <span className={`mt-1 block text-xs ${error ? "text-red-400" : "text-slate-500"}`}>
          {error || helper}
        </span>
      )}
    </label>
  );
}
