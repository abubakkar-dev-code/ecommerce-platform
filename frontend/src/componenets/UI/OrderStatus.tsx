const colors: Record<string, string> = {
  paid: "bg-success/10 text-success", confirmed: "bg-success/10 text-success", delivered: "bg-success/10 text-success",
  pending: "bg-warning/10 text-warning", payment_review: "bg-warning/10 text-warning",
  failed: "bg-error/10 text-error", cancelled: "bg-error/10 text-error", expired: "bg-error/10 text-error",
  refunded: "bg-primary/10 text-primary",
};

export default function OrderStatus({ status, label }: { status: string; label?: string }) {
  return <span className={`inline-flex w-fit rounded-control px-2.5 py-1 text-xs font-semibold capitalize ${colors[status] ?? "bg-surface text-text"}`}>
    {label && `${label} · `}{status.replaceAll("_", " ")}
  </span>;
}
