import React from "react";

const styles = {
  info: "bg-sky-500/10 text-sky-200 border-sky-500/30",
  error: "bg-red-500/10 text-red-200 border-red-500/30",
  success: "bg-emerald-500/10 text-emerald-200 border-emerald-500/30",
};

export default function Alert({ variant = "info", message }) {
  if (!message) return null;
  return (
    <div
      className={`rounded-xl border px-4 py-3 text-sm shadow-sm ${
        styles[variant] || styles.info
      }`}
    >
      {message}
    </div>
  );
}
