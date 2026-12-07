import type { ReactNode } from "react";

const labels = {
  "in-stock": "In stock",
  "out-of-stock": "Out of stock",
  unavailable: "Unavailable",
  unknown: "Couldn’t verify stock",
  loading: "Checking stock…",
  error: "Couldn’t check stock.",
};

export default function StockStatus({ availability, children, announce = false, className = "" }: {
  availability: keyof typeof labels;
  children?: ReactNode;
  announce?: boolean;
  className?: string;
}) {
  const tone = availability === "in-stock" ? "text-success" : availability === "loading" ? "text-muted" : "text-error";
  return <p role={announce ? "status" : undefined} className={`text-xs font-semibold ${tone} ${className}`}>
    {children ?? labels[availability]}
  </p>;
}
