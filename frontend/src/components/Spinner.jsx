import React from "react";

export default function Spinner({ size = "sm", className = "" }) {
  const sizes = {
    sm: "h-4 w-4 border-2",
    md: "h-5 w-5 border-2",
    lg: "h-6 w-6 border-2",
  };
  return (
    <span
      className={`inline-block animate-spin rounded-full border-current border-t-transparent ${
        sizes[size] || sizes.sm
      } ${className}`}
    />
  );
}
