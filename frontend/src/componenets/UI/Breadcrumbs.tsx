import { FiChevronRight } from "react-icons/fi";
import { Link } from "react-router-dom";

export default function Breadcrumbs({ links, current }: {
  links: { to: string; label: string }[];
  current: string;
}) {
  return <nav aria-label="Breadcrumb">
    <ol className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-muted">
      {links.map(({ to, label }) => <li key={to} className="flex min-w-0 items-center gap-2">
        <Link to={to} className="inline-flex min-h-9 items-center wrap-anywhere hover:text-primary hover:underline">{label}</Link>
        <FiChevronRight className="shrink-0" aria-hidden="true" />
      </li>)}
      <li aria-current="page" className="min-w-0 wrap-anywhere text-text">{current}</li>
    </ol>
  </nav>;
}
