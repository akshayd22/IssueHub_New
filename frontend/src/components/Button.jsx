import React from "react";

const styles = {
  primary:
    "bg-gradient-to-r from-brand-600 via-brand-500 to-brand-500 text-white shadow-lg shadow-brand-600/30 hover:from-brand-500 hover:via-brand-400 hover:to-brand-400 focus:ring-brand-500/40 disabled:from-brand-300 disabled:to-brand-300",
  secondary:
    "bg-slate-900/80 text-slate-100 border border-slate-700 shadow-sm hover:border-brand-400 hover:text-white hover:shadow-md disabled:text-slate-500",
  ghost: "bg-transparent text-slate-300 hover:bg-slate-800 hover:text-white",
};

export default function Button({ variant = "primary", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold tracking-tight transition focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed";
  return <button className={`${base} ${styles[variant]} ${className}`} {...props} />;
}
