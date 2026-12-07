import formatPrice from "../../utils/formatPrice";
import { isAxiosError } from "axios";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiArrowRight, FiMinus, FiPlus, FiShoppingBag, FiTrash2 } from "react-icons/fi";
import { Flip } from "gsap/Flip";
import { allowsMotion, gsap, responsiveMotion, useGSAP } from "../../animation/motion";
import useEntrance from "../../animation/useEntrance";
import BackButton from "../../componenets/UI/BackButton";
import PriceBreakdown from "../../componenets/UI/PriceBreakdown";
import { StoreSkeleton, StoreState } from "../../componenets/UI/StoreState";
import productPlaceholder from "../../componenets/products/product-placeholder.svg";
import StockStatus from "../../componenets/products/StockStatus";
import apiError from "../../services/apiError";
import cartService, { type Cart as CartData, type CartLine } from "../../services/cartService";

gsap.registerPlugin(Flip);

const itemColumns = "xl:grid-cols-[minmax(0,1fr)_8.5rem_minmax(7rem,0.28fr)]";

function CartImage({ url }: { url?: string }) {
  const [failed, setFailed] = useState(false);
  const source = url && !failed ? url : undefined;
  return (
    <img
      src={source ?? productPlaceholder}
      alt=""
      className="size-16 rounded-control bg-background object-contain sm:size-24"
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
  const [draft, setDraft] = useState<string>();
  const editing = draft !== undefined;
  const canEditQuantity = Boolean(varient) && availability !== "unavailable";
  const maxQuantity = availability === "in-stock" ? Number.MAX_SAFE_INTEGER : quantity;
  const name = product?.name ?? "Unavailable product";
  const variantLabel = varient
    ? Object.entries(varient.attributes ?? {}).map(([key, value]) => `${key}: ${value}`).join(" · ") || varient.sku
    : "Variant unavailable";
  const productLink = product && product.isActive !== false
    ? `/products/${product._id}${varient ? "?" + new URLSearchParams({ variant: varient._id }) : ""}`
    : undefined;

  const applyQuantity = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("quantity");
    if (busy || !canEditQuantity || !varient || !(field instanceof HTMLInputElement)) return;
    const next = field.valueAsNumber;
    if (!Number.isSafeInteger(next) || next < 1 || next > maxQuantity) return;
    setDraft(undefined);
    if (next !== quantity) onChange(varient._id, next);
  };

  return (
    <article data-flip-id={item._id} data-motion-enter
      className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 py-4 sm:gap-x-5 sm:py-5 ${itemColumns}`}>
      <div className="col-span-2 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-3 sm:gap-5 xl:col-span-1">
        <CartImage key={image} url={image} />
        <div className="min-w-0 space-y-1">
          <h2 className="text-base font-bold wrap-anywhere sm:text-lg">
            {productLink ? <Link to={productLink} className="hover:text-primary hover:underline">{name}</Link> : name}
          </h2>
          <p className="text-sm wrap-anywhere text-muted">{variantLabel}</p>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-sm wrap-anywhere text-muted tabular-nums">{formatPrice(price)} each</p>
            <StockStatus availability={availability} />
          </div>
        </div>
      </div>
      <form role="group" aria-label={`Quantity for ${name}`} onSubmit={applyQuantity} className="w-fit xl:justify-self-center">
        <div className="flex items-center rounded-control border border-field-border">
          <button
            type="button"
            aria-label={`Decrease quantity for ${name}`}
            className="store-icon disabled:opacity-40"
            disabled={busy || editing || !canEditQuantity || quantity <= 1}
            onClick={() => varient && onChange(varient._id, quantity - 1)}
          >
            <FiMinus aria-hidden="true" />
          </button>
          <input
            type="number"
            name="quantity"
            aria-label={`Quantity for ${name}`}
            inputMode="numeric"
            min={1}
            max={maxQuantity}
            step={1}
            required
            value={draft ?? quantity}
            readOnly={busy || !canEditQuantity}
            onChange={(event) => setDraft(event.target.value === String(quantity) ? undefined : event.target.value)}
            className="min-h-11 w-10 appearance-none text-center text-sm font-semibold tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label={`Increase quantity for ${name}`}
            className="store-icon disabled:opacity-40"
            disabled={busy || editing || !canEditQuantity || quantity >= maxQuantity}
            onClick={() => varient && onChange(varient._id, quantity + 1)}
          >
            <FiPlus aria-hidden="true" />
          </button>
        </div>
        {editing && <div className="flex justify-between gap-3 px-1">
          <button className="store-link" type="submit" disabled={busy || !canEditQuantity}>Apply</button>
          <button className="store-link text-muted" type="button" onClick={() => setDraft(undefined)}>Cancel</button>
        </div>}
      </form>
      <div className="grid min-w-0 justify-items-end text-right">
        <p className="text-lg font-bold wrap-anywhere tabular-nums sm:text-xl"><span className="sr-only">Item total </span>{formatPrice(itemTotal)}</p>
        <button
          type="button"
          aria-label={`Remove ${name}, ${variantLabel}`}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-error hover:underline disabled:opacity-50"
          disabled={busy || !varient}
          onClick={() => varient && onRemove(varient._id)}
        >
          <FiTrash2 aria-hidden="true" /> Remove
        </button>
      </div>
    </article>
  );
}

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
      setActionError(apiError(error, "Couldn’t update your cart. Please try again."));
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
      <BackButton fallbackTo="/products" className="mb-4" />
      <header className="store-page-header flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
        <div>
          <h1 className="store-title">Shopping bag</h1>
          {items.length > 0 && <p className="mt-2 text-sm font-semibold text-muted">{quantity} {quantity === 1 ? "item" : "items"} in your bag</p>}
        </div>
        {items.length > 0 && <Link to="/products" className="store-link"><FiArrowLeft aria-hidden="true" /> Continue shopping</Link>}
      </header>
      {actionError && <p role="alert" className="store-alert mb-5">{actionError}</p>}
      {loadError ? (
        <StoreState title="Couldn’t load your shopping bag." error>
          <button
            type="button"
            className="store-link"
            onClick={() => {
              setLoadError(false);
              setActionError("");
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </button>
        </StoreState>
      ) : !cart ? (
        <StoreSkeleton label="Loading your shopping bag…" compact count={2} />
      ) : items.length === 0 ? (
        <div data-cart-empty className="grid justify-items-center gap-4 rounded-panel border border-border bg-surface px-5 py-10 text-center sm:py-16">
          <span className="store-mark size-12 text-xl"><FiShoppingBag aria-hidden="true" /></span>
          <h2 className="text-xl font-bold">Your shopping bag is empty.</h2>
          <Link to="/products" className="store-button">Browse products <FiArrowRight aria-hidden="true" /></Link>
        </div>
      ) : (
        <>
          <p role="status" className="sr-only">{busy ? "Updating your cart…" : ""}</p>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(18rem,3fr)] lg:gap-8">
            <section aria-label="Bag items">
              <div aria-hidden="true" className={`hidden gap-x-5 pb-3 text-sm font-semibold text-muted xl:grid ${itemColumns}`}>
                <span>Product</span><span className="text-center">Quantity</span><span className="text-right">Item total</span>
              </div>
              <ul className="divide-y divide-border border-y border-border">
                {items.map((item) => (
                  <li key={item._id}>
                    <CartRow
                      item={item}
                      busy={busy}
                      onChange={(id, newQuantity) => void changeCart(() => cartService.updateQuantity(id, newQuantity))}
                      onRemove={(id) => void changeCart(() => cartService.removeItem(id))}
                    />
                  </li>
                ))}
              </ul>
            </section>
            <aside className="store-panel h-fit bg-surface lg:sticky lg:top-6">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Order summary</h2>
              <div className="mt-5">
                <PriceBreakdown subtotal={cart.totalAmount} />
              </div>
              <div className="mt-5 space-y-3 text-center">
                {!canCheckout && !busy && (
                  <p className="text-sm text-error">Update unavailable items before starting a new checkout.</p>
                )}
                {busy ? <button type="button" className="store-button w-full" disabled>Updating bag…</button> : canCheckout ? (
                  <Link to="/checkout" className="store-button w-full">
                    Proceed to checkout <FiArrowRight aria-hidden="true" />
                  </Link>
                ) : (
                  <Link to="/checkout" className="store-link">Resume an existing checkout</Link>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

export default Cart;
