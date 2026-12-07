import formatPrice from "../../utils/formatPrice";
export default function PriceBreakdown({ subtotal, shippingCharge, total, totalLabel = "Total" }: {
  subtotal: number;
  shippingCharge?: number;
  total?: number;
  totalLabel?: string;
}) {
  return <dl className="grid gap-3 text-sm tabular-nums">
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">Items subtotal</dt>
      <dd className="min-w-0 text-right font-semibold wrap-anywhere">{formatPrice(subtotal)}</dd>
    </div>
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">Shipping</dt>
      <dd className="min-w-0 text-right font-semibold wrap-anywhere">
        {shippingCharge === undefined ? "Calculated at checkout" : shippingCharge === 0 ? "Free" : formatPrice(shippingCharge)}
      </dd>
    </div>
    {total !== undefined && <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3 text-base font-bold">
      <dt>{totalLabel}</dt>
      <dd className="min-w-0 text-right wrap-anywhere">{formatPrice(total)}</dd>
    </div>}
  </dl>;
}
