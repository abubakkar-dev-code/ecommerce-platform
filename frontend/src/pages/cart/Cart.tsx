import { isAxiosError } from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Flip } from "gsap/Flip";
import { allowsMotion, gsap, responsiveMotion, useGSAP } from "../../animation/motion";
import useEntrance from "../../animation/useEntrance";
import productPlaceholder from "../../componenets/products/product-placeholder.svg";
import cartService, { type Cart as CartData, type CartLine } from "../../services/cartService";

gsap.registerPlugin(Flip);

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

const availabilityLabels: Record<CartLine["availability"], string> = {
  "in-stock": "In stock",
  "out-of-stock": "Out of stock",
  unavailable: "Unavailable",
  unknown: "Couldn’t verify stock",
};

function CartImage({ url, name }: { url?: string; name: string }) {
  const [failed, setFailed] = useState(false);
  const source = url && !failed ? url : undefined;
  return (
    <img
      src={source ?? productPlaceholder}
      alt={name}
      className="size-20 shrink-0 rounded-control bg-surface object-contain sm:size-28"
      onError={source ? () => setFailed(true) : undefined}
    />
  );
}

type CartRowProps = {
  item: CartLine;
  busy: boolean;
  onChange: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
};

function CartRow({ item, busy, onChange, onRemove }: CartRowProps) {
  const { product, varient, quantity, price, itemTotal, image, availability } = item;
  const name = product?.name ?? "Unavailable product";
  const variantLabel = varient
    ? Object.entries(varient.attributes ?? {}).map(([key, value]) => `${key}: ${value}`).join(" · ") || varient.sku
    : "Variant unavailable";

  return (
    <article data-flip-id={item._id} data-motion-enter className="flex flex-col gap-5 border-b border-border py-5 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex min-w-0 gap-4 sm:gap-6">
        <CartImage key={image} url={image} name={name} />
        <div className="min-w-0">
          <h2 className="font-semibold break-words text-text">{name}</h2>
          <p className="text-sm font-semibold break-words text-muted">{variantLabel}</p>
          <p className="mt-1 text-sm text-muted">{currency.format(price)} each</p>
          <p className={`mt-2 text-sm font-bold ${availability === "in-stock" ? "text-success" : "text-error"}`}>
            {availabilityLabels[availability]}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 xl:gap-6">
        <div className="flex items-center gap-2 rounded-control border border-border">
          <button
            type="button"
            aria-label={`Decrease quantity for ${name}`}
            className="size-11 rounded-control hover:bg-surface disabled:opacity-40"
            disabled={busy || !varient || quantity <= 1 || availability === "unavailable"}
            onClick={() => varient && onChange(varient._id, quantity - 1)}
          >
            −
          </button>
          <span className="min-w-5 text-center tabular-nums">{quantity}</span>
          <button
            type="button"
            aria-label={`Increase quantity for ${name}`}
            className="size-11 rounded-control hover:bg-surface disabled:opacity-40"
            disabled={busy || !varient || availability !== "in-stock"}
            onClick={() => varient && onChange(varient._id, quantity + 1)}
          >
            +
          </button>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold text-black">{currency.format(itemTotal)}</p>
          <button
            type="button"
            aria-label={`Remove ${name}, ${variantLabel}`}
            className="min-h-11 text-sm font-bold text-error hover:underline disabled:opacity-50"
            disabled={busy || !varient}
            onClick={() => varient && onRemove(varient._id)}
          >
            Remove
          </button>
        </div>
      </div>
    </article>
  );
}

const shoppingLinkClass = "text-sm font-semibold text-primary hover:underline";

function Cart() {
  const [cart, setCart] = useState<CartData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mutationPending = useRef(false);
  const readController = useRef<AbortController | null>(null);
  const itemsRegion = useRef<HTMLDivElement>(null);
  const layout = useRef<ReturnType<typeof Flip.getState> | null>(null);
  useEntrance(itemsRegion, { ready: Boolean(cart?.cartItems.length) });

  const publishCart = useCallback((next: CartData) => {
    const rows = Array.from(itemsRegion.current?.querySelectorAll<HTMLElement>("[data-flip-id]") ?? []);
    const changed = rows.length !== next.cartItems.length ||
      rows.some((row, index) => row.dataset.flipId !== next.cartItems[index]?._id);
    layout.current = changed && rows.length && allowsMotion() ? Flip.getState(rows, { simple: true }) : null;
    setCart(next);
  }, []);

  useGSAP(() => {
    const previous = layout.current;
    layout.current = null;
    if (!previous) return;
    return responsiveMotion(() => {
      const rows = itemsRegion.current?.querySelectorAll("[data-flip-id]");
      if (rows?.length) {
        Flip.from(previous, { targets: rows, simple: true, prune: true, scale: true,
          duration: 0.26, ease: "power2.out",
          onEnter: (entering: Element[]) => gsap.fromTo(entering, { y: 6, opacity: 0.72 }, {
            y: 0, opacity: 1, duration: 0.24, ease: "power2.out", clearProps: "transform,opacity",
          }),
        });
      } else {
        const empty = itemsRegion.current?.querySelector("[data-cart-empty]");
        if (empty) gsap.fromTo(empty, { y: 5, opacity: 0.74 }, {
          y: 0, opacity: 1, duration: 0.22, ease: "power2.out", clearProps: "transform,opacity",
        });
      }
    });
  }, { scope: itemsRegion, dependencies: [cart], revertOnUpdate: true });

  useEffect(() => {
    const controller = new AbortController();
    readController.current = controller;
    const refresh = () => {
      if (!mutationPending.current && document.visibilityState === "visible") {
        setAttempt((value) => value + 1);
      }
    };
    window.addEventListener("focus", refresh);
    cartService.getCart(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          publishCart(data);
          setLoadError(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      });
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [attempt, publishCart]);

  const changeCart = async (action: () => Promise<void>) => {
    if (mutationPending.current) return;
    mutationPending.current = true;
    readController.current?.abort();
    setBusy(true);
    setActionError("");
    try {
      await action();
    } catch (error) {
      if (isAxiosError<{ message?: string }>(error) && error.response?.status === 401) {
        setBusy(false);
        mutationPending.current = false;
        return;
      }
      const message = isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined;
      setActionError(message || "Couldn’t update your cart. Please try again.");
    }

    try {
      publishCart(await cartService.getCart());
      setLoadError(false);
    } catch {
      setCart(null);
      setLoadError(true);
    } finally {
      setBusy(false);
      mutationPending.current = false;
    }
  };

  const items = cart?.cartItems ?? [];
  const quantity = items.reduce((count, item) => count + item.quantity, 0);
  const canCheckout = !busy && items.every((item) => item.availability === "in-stock");

  return (
    <div ref={itemsRegion} className="store-page">
      <h1 className="store-title">Shopping bag</h1>
      {actionError && <p role="alert" className="store-alert mt-4">{actionError}</p>}
      {loadError ? (
        <div className="store-alert mt-4">
          <p role="alert" className="text-error">Couldn’t load your cart.</p>
          <button
            type="button"
            className={`mt-2 ${shoppingLinkClass}`}
            onClick={() => {
              setLoadError(false);
              setActionError("");
              setAttempt((value) => value + 1);
            }}
          >
            Retry
          </button>
        </div>
      ) : !cart ? (
        <div role="status" className="store-empty mt-4"><span>Loading your cart…</span><div aria-hidden="true" className="mt-4 h-24 rounded-xl bg-surface motion-safe:animate-pulse" /></div>
      ) : items.length === 0 ? (
        <div data-cart-empty className="store-empty mt-4">
          <p className="mb-3 text-sm text-muted">Your cart is empty.</p>
          <Link to="/products" className={shoppingLinkClass}>Continue shopping</Link>
        </div>
      ) : (
        <>
          <p className="mt-2 text-xs font-bold text-muted">{quantity} {quantity === 1 ? "item" : "items"} in your cart</p>
          <p role="status" className="sr-only">{busy ? "Updating your cart…" : ""}</p>
          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(16rem,3fr)] lg:gap-8">
            <div className="border-t border-border">
              {items.map((item) => (
                <CartRow
                  key={item._id}
                  item={item}
                  busy={busy}
                  onChange={(id, newQuantity) => void changeCart(() => cartService.updateQuantity(id, newQuantity))}
                  onRemove={(id) => void changeCart(() => cartService.removeItem(id))}
                />
              ))}
            </div>
            <aside className="store-panel h-fit bg-surface lg:sticky lg:top-6">
              <h2 className="store-section-title">Order summary</h2>
              <div className="mt-6 flex justify-between gap-4 border-b border-border pb-4">
                <span className="text-sm font-bold text-muted">Subtotal</span>
                <span className="font-semibold">{currency.format(cart.totalAmount)}</span>
              </div>
              <div className="mt-5 space-y-3 text-center">
                {!canCheckout && !busy && (
                  <p className="text-sm text-error">Update unavailable items before starting a new checkout.</p>
                )}
                {canCheckout ? (
                  <Link to="/checkout" className="store-button w-full">
                    Proceed to checkout
                  </Link>
                ) : (
                  <Link to="/checkout" className="block text-sm font-semibold text-primary hover:underline">Resume an existing checkout</Link>
                )}
                <Link to="/products" className={shoppingLinkClass}>Continue shopping</Link>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

export default Cart;
