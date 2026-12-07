import type { ReactNode } from "react";

export default function ProductGrid({ children, columns = 4, busy }: {
  children: ReactNode;
  columns?: 3 | 4;
  busy?: boolean;
}) {
  const desktopColumns = columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4";

  return <div className={`grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:gap-x-6 ${desktopColumns}`} aria-busy={busy}>
    {children}
  </div>;
}
