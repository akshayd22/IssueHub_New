import React from "react";

export default function Card({ className = "", children }) {
  return (
    <div
      className={`rounded-2xl border border-slate-800/70 bg-slate-900/80 p-6 shadow-[0_20px_50px_-30px_rgba(2,6,23,0.8)] backdrop-blur-sm ${className}`}
    >
      {children}
    </div>
  );
}
