import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import cartService, { type Cart } from "../../services/cartService";
import useEntrance from "../../animation/useEntrance";
import CatalogImage from "../products/CatalogImage";
import Drawer from "../UI/Drawer";
import { StoreSkeleton, StoreState } from "../UI/StoreState";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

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

  return <Drawer title="Shopping bag" triggerLabel={count ? "Cart, " + count + (count === 1 ? " item" : " items") : "Cart"}
    label={icon} onOpenChange={(next) => {
      setOpen(next);
      if (!next) setResult(undefined);
    }}>
    {!result ? <StoreSkeleton label="Loading your shopping bag…" compact count={2} />
      : "error" in result ? <StoreState title="Couldn’t load your shopping bag." error>
        <button type="button" className="store-link" onClick={() => {
          setResult(undefined);
          setAttempt((value) => value + 1);
        }}>Try again</button>
      </StoreState> : result.cart.cartItems.length ? <>
        <ul ref={items} className="divide-y divide-border">
          {result.cart.cartItems.map((item) => <li key={item._id} data-motion-enter className="flex gap-3 py-3">
            <CatalogImage src={item.image} alt="" className="size-14 shrink-0 rounded-control bg-surface object-contain" />
            <div className="min-w-0 break-words text-sm">
              <p className="font-bold">{item.product?.name ?? "Unavailable product"}</p>
              <p className="text-muted">{item.quantity} × {currency.format(item.price)}</p>
            </div>
          </li>)}
        </ul>
        <p className="flex justify-between gap-2 border-t border-border py-4 text-sm font-bold">
          Subtotal <span>{currency.format(result.cart.totalAmount)}</span>
        </p>
      </> : <StoreState title="Your shopping bag is empty." />}
    <Link to="/cart" className="store-button mt-4 w-full">View full cart</Link>
  </Drawer>;
}
