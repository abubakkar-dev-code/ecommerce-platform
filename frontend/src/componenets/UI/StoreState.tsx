import type { ReactNode } from "react";

export function StoreState({ title, children, error = false }: {
  title: string;
  children?: ReactNode;
  error?: boolean;
}) {
  return <div className={error ? "store-alert space-y-2" : "store-empty space-y-2"} role={error ? "alert" : undefined}>
    <p className="font-bold text-text">{title}</p>
    {children}
  </div>;
}

export function StoreSkeleton({ label, count = 3, compact = false }: {
  label: string;
  count?: number;
  compact?: boolean;
}) {
  return <div role="status" className={compact ? "grid gap-3" : "grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6"}>
    <span className="sr-only">{label}</span>
    {Array.from({ length: count }, (_, index) => (
      <div key={index} aria-hidden="true" className={compact ? "store-skeleton h-16" : "space-y-3"}>
        {!compact && <><div className="store-skeleton aspect-square" /><div className="store-skeleton h-3 w-2/3" /></>}
      </div>
    ))}
  </div>;
}
