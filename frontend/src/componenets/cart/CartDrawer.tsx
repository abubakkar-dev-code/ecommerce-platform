import formatPrice from "../../utils/formatPrice";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiShoppingBag } from "react-icons/fi";
import cartService, { type Cart } from "../../services/cartService";
import useEntrance from "../../animation/useEntrance";
import CatalogImage from "../products/CatalogImage";
import Drawer from "../UI/Drawer";
import { StoreSkeleton, StoreState } from "../UI/StoreState";
import PriceBreakdown from "../UI/PriceBreakdown";

export default function CartDrawer({ count, icon }: { count?: number; icon: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ cart: Cart } | { error: true }>();
  const [attempt, setAttempt] = useState(0);
  const items = useRef<HTMLUListElement>(null);
  const cart = result && "cart" in result ? result.cart : undefined;
  useEntrance(items, { ready: Boolean(open && cart?.cartItems.length), sequence: String(attempt) });

  useEffect(() => {
    if (!open) return;
    let controller: AbortController | undefined;
    const refresh = () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      cartService.getCart(request.signal).then(
        (data) => { if (!request.signal.aborted) setResult({ cart: data }); },
        () => { if (!request.signal.aborted) setResult({ error: true }); },
      );
    };
    refresh();
    window.addEventListener("cart-updated", refresh);
    return () => {
      controller?.abort();
      window.removeEventListener("cart-updated", refresh);
    };
  }, [open, attempt]);

  const viewBag = <Link to="/cart" className="store-button w-full">View shopping bag <FiArrowRight aria-hidden="true" /></Link>;

  return <Drawer title="Shopping bag" triggerLabel={count ? "Cart, " + count + (count === 1 ? " item" : " items") : "Cart"}
    label={icon} onOpenChange={(next) => {
      setOpen(next);
      if (!next) setResult(undefined);
    }}>
    {!result ? <div className="space-y-4">
      <StoreSkeleton label="Loading your shopping bag…" compact count={2} />
      {viewBag}
    </div> : "error" in result ? <div className="space-y-4">
      <StoreState title="Couldn’t load your shopping bag." error>
        <button type="button" className="store-link" onClick={() => {
          setResult(undefined);
          setAttempt((value) => value + 1);
        }}>Try again</button>
      </StoreState>
      {viewBag}
    </div> : result.cart.cartItems.length ? <>
        <ul ref={items} aria-label="Bag items" className="divide-y divide-border">
          {result.cart.cartItems.map((item) => <li key={item._id} data-motion-enter className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-3">
            <CatalogImage src={item.image} alt="" className="size-16 rounded-control bg-background object-contain" />
            <div className="min-w-0 break-words text-sm">
              <p className="font-bold">{item.product?.name ?? "Unavailable product"}</p>
              {item.varient && <p className="text-muted">{Object.values(item.varient.attributes ?? {}).join(" · ") || item.varient.sku}</p>}
              <div className="mt-1 flex flex-wrap justify-between gap-x-2 text-muted tabular-nums">
                <p>{item.quantity} × {formatPrice(item.price)}</p>
                <p className="font-semibold text-text"><span className="sr-only">Item total </span>{formatPrice(item.itemTotal)}</p>
              </div>
              {item.availability !== "in-stock" && <p className="mt-1 text-xs font-semibold text-error">Check availability in your bag</p>}
            </div>
          </li>)}
        </ul>
        <div className="sticky -bottom-5 space-y-3 border-t border-border bg-paper pt-4 pb-5">
          <PriceBreakdown subtotal={result.cart.totalAmount} />
          {viewBag}
        </div>
      </> : <div className="grid justify-items-center gap-3 rounded-panel border border-border bg-surface px-4 py-7 text-center">
        <span className="store-mark"><FiShoppingBag aria-hidden="true" /></span>
        <p className="font-bold">Your shopping bag is empty.</p>
        <Link to="/products" className="store-link">Browse products <FiArrowRight aria-hidden="true" /></Link>
      </div>}
  </Drawer>;
}
