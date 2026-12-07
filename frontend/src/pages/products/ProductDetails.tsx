import formatPrice from "../../utils/formatPrice";
import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { useSelector } from "react-redux";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FiHeart, FiMaximize2, FiMinus, FiPlus, FiShoppingBag } from "react-icons/fi";
import BackButton from "../../componenets/UI/BackButton";
import { StoreSkeleton, StoreState } from "../../componenets/UI/StoreState";
import Rating from "../../componenets/products/Rating";
import RelatedProducts from "../../componenets/products/RelatedProducts";
import StockStatus from "../../componenets/products/StockStatus";
import Breadcrumbs from "../../componenets/UI/Breadcrumbs";
import toast from "react-hot-toast";
import useEntrance from "../../animation/useEntrance";
import productPlaceholder from "../../componenets/products/product-placeholder.svg";
import type { Product, ProductVariant } from "../../redux/slices/productSlice";
import type { RootState } from "../../redux/store";
import cartService from "../../services/cartService";
import accountService from "../../services/accountService";
import apiError from "../../services/apiError";
import productService, { getCatalogAvailability } from "../../services/productService";

const pageClass = "store-page";
const objectId = /^[a-f\d]{24}$/i;

function GalleryImage({ src, alt, className }: { src?: string; alt: string; className: string }) {
  const [failed, setFailed] = useState(false);
  const source = src && !failed ? src : undefined;

  return (
    <img
      src={source ?? productPlaceholder}
      alt={alt}
      className={className}
      onError={source ? () => setFailed(true) : undefined}
    />
  );
}

function ProductGallery({ product }: { product: Product }) {
  const images = product.images?.[0];
  const primaryImage = images?.primaryImage?.trim();
  const photos = [
    ...(primaryImage ? [{ src: primaryImage, label: "Primary image" }] : []),
    ...(images?.thumbnails ?? []).flatMap(({ url }, index) => {
      const src = url.trim();
      return src ? [{ src, label: `Product image ${index + 2}` }] : [];
    }),
  ];
  const [selectedPhoto, setSelectedPhoto] = useState(photos[0]?.src);
  const preview = useRef<HTMLDialogElement>(null);
  const media = useRef<HTMLElement>(null);
  const [imageState, setImageState] = useState({ src: photos[0]?.src, changed: false });
  const visiblePhoto = imageState.src;
  useEntrance(media, { ready: imageState.changed, sequence: visiblePhoto });

  useEffect(() => {
    if (!selectedPhoto || selectedPhoto === visiblePhoto) return;
    const image = new Image();
    const ready = () => setImageState({ src: selectedPhoto, changed: true });
    image.onload = ready;
    image.onerror = ready;
    image.src = selectedPhoto;
    return () => { image.onload = null; image.onerror = null; };
  }, [selectedPhoto, visiblePhoto]);

  return (
    <section ref={media} className="min-w-0" aria-label="Product images">
      <button type="button" disabled={!selectedPhoto} aria-label="Enlarge product image"
        onClick={() => preview.current?.showModal()}
        className="group relative block aspect-square w-full overflow-hidden rounded-panel border border-border bg-surface enabled:cursor-zoom-in">
        <span key={visiblePhoto} data-motion-enter className="block h-full w-full">
          <GalleryImage src={visiblePhoto} alt={product.name} className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.025] sm:p-6" />
        </span>
        {selectedPhoto && <FiMaximize2 aria-hidden="true" className="absolute right-3 bottom-3 rounded-control bg-paper p-2 text-4xl" />}
      </button>
      <dialog ref={preview} aria-label="Enlarged product image" className="m-auto w-[min(90vw,56rem)] rounded-panel bg-paper p-4 backdrop:bg-ink/70">
        <form method="dialog" className="mb-2 text-right"><button className="store-secondary">Close</button></form>
        <GalleryImage key={visiblePhoto} src={visiblePhoto} alt={product.name} className="max-h-[75dvh] w-full object-contain" />
      </dialog>
      {photos.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          {photos.map(({ src, label }, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              aria-label={label}
              aria-pressed={src === selectedPhoto}
              onClick={() => setSelectedPhoto(src)}
              className="h-16 w-16 overflow-hidden rounded-control border border-border bg-surface hover:border-primary aria-pressed:ring-2 aria-pressed:ring-primary sm:h-20 sm:w-20"
            >
              <GalleryImage src={src} alt="" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

type Availability = "loading" | "in-stock" | "out-of-stock" | "unavailable" | "error";

const availabilityMessages: Partial<Record<Availability, string>> = {
  unavailable: "Inventory is unavailable for this variant.",
  error: "Couldn’t check stock. Select the variant again or refresh the page.",
};

function VariantPurchase({ productId, variant }: { productId: string; variant: ProductVariant }) {
  const [stock, setStock] = useState<{ version: number; availability: Availability }>();
  const [action, setAction] = useState<"cart" | "buy">();
  const pending = useRef(false);
  const [quantity, setQuantity] = useState("1");
  const [stockVersion, setStockVersion] = useState(0);
  const reportedAvailability = getCatalogAvailability(variant);
  const needsStockRequest = stockVersion > 0 || reportedAvailability === undefined;
  const availability = needsStockRequest
    ? (stock?.version === stockVersion ? stock.availability : "loading")
    : reportedAvailability;
  const validQuantity = /^[1-9]\d*$/.test(quantity) && Number.isSafeInteger(Number(quantity));
  const { isAuthenticated, status: sessionStatus } = useSelector((state: RootState) => state.userInfo);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (!needsStockRequest) return;
    const controller = new AbortController();
    productService.getVariantAvailability(variant._id, controller.signal)
      .then((inStock) => {
        if (!controller.signal.aborted) setStock({ version: stockVersion, availability: inStock ? "in-stock" : "out-of-stock" });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setStock({ version: stockVersion, availability: isAxiosError(error) && error.response?.status === 404 ? "unavailable" : "error" });
      });
    return () => controller.abort();
  }, [variant._id, stockVersion, needsStockRequest]);

  const signIn = () => {
    const query = new URLSearchParams(search);
    query.set("variant", variant._id);
    navigate("/auth/login", { state: { from: pathname + "?" + query.toString() } });
  };

  const canPurchase = availability === "in-stock" && sessionStatus !== "checking" && validQuantity && Number.isFinite(variant.price);
  const discount = typeof variant.comparedAt === "number" && Number.isFinite(variant.comparedAt) &&
    Number.isFinite(variant.price) && variant.comparedAt > variant.price ? variant.comparedAt - variant.price : 0;

  const addToCart = async (destination: "cart" | "buy") => {
    if (!canPurchase || pending.current) return;
    if (!isAuthenticated) {
      signIn();
      return;
    }

    pending.current = true;
    setAction(destination);
    try {
      if (!await productService.getVariantAvailability(variant._id, undefined, Number(quantity))) {
        toast.error("The requested quantity is unavailable.");
        return;
      }
      if (destination === "buy") {
        const intent = new URLSearchParams({ product: productId, variant: variant._id, quantity });
        navigate("/checkout?" + intent.toString());
      } else {
        await cartService.addItem(productId, variant._id, Number(quantity));
        toast.success("Added to cart");
      }
    } catch (error) {
      if (isAxiosError<{ message?: string }>(error)) {
        if (error.response?.status === 401) {
          signIn();
          return;
        }
        toast.error(error.response?.data?.message || "Couldn’t add this item to your cart.");
      } else {
        toast.error("Couldn’t add this item to your cart.");
      }
    } finally {
      pending.current = false;
      setAction(undefined);
      setStockVersion((version) => version + 1);
    }
  };

  return (
    <div className="space-y-4 border-y border-border py-5 sm:py-6">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-3xl font-bold">{Number.isFinite(variant.price) ? formatPrice(variant.price) : "Pricing unavailable"}</span>
        {typeof variant.comparedAt === "number" && Number.isFinite(variant.comparedAt) && variant.comparedAt > variant.price && (
          <del className="text-lg text-muted">{formatPrice(variant.comparedAt)}</del>
        )}
        {discount > 0 && <span className="rounded-control bg-mint px-2 py-1 text-xs font-semibold text-ink">Save {formatPrice(discount)}</span>}
      </div>
      <StockStatus availability={availability} announce className="text-sm">
        {availabilityMessages[availability]}
      </StockStatus>
      {(availability === "error" || availability === "unavailable" || availability === "out-of-stock") && <button type="button" onClick={() => setStockVersion((version) => version + 1)}
        className="text-sm font-semibold text-primary hover:underline">Check stock again</button>}
      <div className="grid w-fit gap-1 text-sm font-semibold">
        <label htmlFor="purchase-quantity">Quantity</label>
        <div className="flex items-center rounded-control border border-field-border">
          <button type="button" className="store-icon disabled:opacity-55" aria-label="Decrease quantity" disabled={!validQuantity || Number(quantity) <= 1}
            onClick={() => setQuantity(String(Number(quantity) - 1))}><FiMinus aria-hidden="true" /></button>
          <input id="purchase-quantity" type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)}
            className="min-h-11 w-14 appearance-none text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
          <button type="button" className="store-icon disabled:opacity-55" aria-label="Increase quantity" disabled={Number(quantity) >= Number.MAX_SAFE_INTEGER}
            onClick={() => setQuantity(String(validQuantity ? Number(quantity) + 1 : 1))}><FiPlus aria-hidden="true" /></button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 min-[23rem]:grid-cols-2">
        <button
          type="button"
          onClick={() => void addToCart("cart")}
          disabled={!canPurchase || !!action}
          className="store-button"
        >
          <FiShoppingBag aria-hidden="true" /> {action === "cart" ? "Adding..." : "Add to cart"}
        </button>
        <button
          type="button"
          onClick={() => void addToCart("buy")}
          disabled={!canPurchase || !!action}
          className="store-secondary"
        >
          {action === "buy" ? "Opening checkout..." : "Buy now"}
        </button>
      </div>
    </div>
  );
}

function SaveProduct({ id }: { id: string }) {
  const authenticated = useSelector((state: RootState) => state.userInfo.isAuthenticated);
  const state = useSelector((store: RootState) => store.userInfo.status);
  const navigate = useNavigate();
  const location = useLocation();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (pending.current) return;
    if (!authenticated) {
      navigate("/auth/login", { state: { from: location.pathname + location.search } });
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      await accountService.saveProduct(id);
      toast.success("Saved to your wishlist");
    } catch (failure) {
      if (isAxiosError(failure) && failure.response?.status === 401) {
        navigate("/auth/login", { state: { from: location.pathname + location.search } });
      } else {
        toast.error(apiError(failure, "Could not save this product."));
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return <button type="button" disabled={busy || state === "checking"}
    onClick={() => void save()} className="store-link disabled:opacity-50">
    <FiHeart aria-hidden="true" /> {busy ? "Saving…" : "Save to wishlist"}
  </button>;
}

function ProductContent({ product }: { product: Product }) {
  const details = useRef<HTMLElement>(null);
  useEntrance(details);
  const variants = product.variants ?? [];
  const [params, setParams] = useSearchParams();
  const selectedVariant = variants.find((variant) => variant._id === params.get("variant")) ?? variants.find((variant) => getCatalogAvailability(variant) === "in-stock") ?? variants[0];
  const specifications = Object.entries(selectedVariant?.attributes ?? {})
    .filter(([label, value]) => label.trim() && value.trim());
  const sku = selectedVariant?.sku?.trim();
  const brand = product.brandDetails ?? (typeof product.brand === "object" ? product.brand : undefined);
  const { rating, reviews } = product;
  const averageRating = typeof rating === "number" && rating > 0 && rating <= 5 ? rating : undefined;
  const reviewCount = typeof reviews === "number" && Number.isSafeInteger(reviews) && reviews >= 0 ? reviews : undefined;
  const reviewSummary = reviewCount === undefined
    ? "Customer reviews are unavailable for this product."
    : reviewCount === 0 && averageRating === undefined
      ? "No customer reviews yet."
      : `${reviewCount.toLocaleString()} ${reviewCount === 1 ? "review" : "reviews"}`;

  return (
    <div className="grid items-start gap-7 md:grid-cols-[1.14fr_0.86fr] lg:gap-12 xl:gap-16">
      <ProductGallery product={product} />
      <section ref={details} className="h-fit space-y-6 border-t border-border pt-5 md:border-t-0 md:pt-2">
        <div data-motion-enter className="space-y-2">
          <Breadcrumbs current={product.name} links={[
            { to: "/products", label: "All products" },
            ...(product.categories ? [{ to: `/products?category=${product.categories._id}`, label: product.categories.name }] : []),
          ]} />
          {brand && <Link className="text-sm font-semibold text-primary hover:underline" to={`/products?brand=${brand._id}`}>{brand.name}</Link>}
          <h1 className="store-title">{product.name}</h1>
        </div>
        {selectedVariant ? (
          <>
            <div data-motion-enter className="space-y-2">
              <label htmlFor="product-variant" className="block text-sm font-semibold">Choose a variant</label>
              <select id="product-variant"
                value={selectedVariant._id}
                onChange={(event) => setParams({ variant: event.target.value }, { replace: true })}
                className="store-input"
              >
                {variants.map((variant) => (
                  <option key={variant._id} value={variant._id}>
                    {Object.entries(variant.attributes ?? {}).map(([name, value]) => `${name}: ${value}`).join(" · ") || variant.sku}
                  </option>
                ))}
              </select>
            </div>
            <VariantPurchase key={selectedVariant._id} productId={product._id} variant={selectedVariant} />
          </>
        ) : (
          <p className="text-sm text-muted">No variants available.</p>
        )}
        <SaveProduct id={product._id} />
        {product.description && <section className="space-y-2 border-t border-border pt-5">
          <h2 className="text-lg font-bold">About this product</h2>
          <p className="leading-relaxed wrap-anywhere whitespace-pre-line text-muted">{product.description}</p>
        </section>}
        {(specifications.length > 0 || sku) && <section aria-labelledby="product-specifications" className="space-y-3 border-t border-border pt-5">
          <h2 id="product-specifications" className="text-lg font-bold">Product specifications</h2>
          <dl className="divide-y divide-border overflow-hidden rounded-control border border-border bg-background text-sm">
            {specifications.map(([label, value]) => <div key={label} className="grid gap-1 px-3 py-3 min-[23rem]:grid-cols-[2fr_3fr] min-[23rem]:gap-3 sm:px-4">
              <dt className="font-semibold wrap-anywhere first-letter:uppercase">{label.trim()}</dt>
              <dd className="wrap-anywhere text-muted">{value.trim()}</dd>
            </div>)}
            {sku && <div className="grid gap-1 px-3 py-3 min-[23rem]:grid-cols-[2fr_3fr] min-[23rem]:gap-3 sm:px-4">
              <dt className="font-semibold">Variant SKU</dt>
              <dd className="font-medium wrap-anywhere text-muted">{sku}</dd>
            </div>}
          </dl>
        </section>}
        <section aria-labelledby="customer-reviews" className="space-y-3 border-t border-border pt-5">
          <h2 id="customer-reviews" className="text-lg font-bold">Customer reviews</h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-control border border-border bg-background px-4 py-3">
            {averageRating !== undefined && <Rating value={averageRating} />}
            {(reviewCount !== undefined || averageRating === undefined) && <p className="text-sm text-muted">{reviewSummary}</p>}
          </div>
        </section>
      </section>
    </div>
  );
}

type ProductRequest = { status: "loading" | "not-found" | "error" } | { status: "ready"; product: Product };

function ProductDetailsContent({ productId }: { productId: string }) {
  const [attempt, setAttempt] = useState(0);
  const [request, setRequest] = useState<ProductRequest>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    productService.getProductById(productId, controller.signal)
      .then((product) => {
        if (!controller.signal.aborted) setRequest({ status: "ready", product });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const notFound = isAxiosError(error) && error.response?.status === 404;
        setRequest({ status: notFound ? "not-found" : "error" });
      });
    return () => controller.abort();
  }, [productId, attempt]);

  if (request.status === "ready") {
    const { product } = request;
    const categoryId = product.category || product.categories?._id;
    return <>
      <ProductContent product={product} />
      {categoryId && objectId.test(categoryId) && <RelatedProducts productId={product._id} categoryId={categoryId} />}
    </>;
  }
  if (request.status === "loading") return <StoreSkeleton label="Loading product…" count={3} compact />;
  if (request.status === "not-found") return <StoreState title="Product not found"><Link to="/products" className="store-link">Browse products</Link></StoreState>;
  return <StoreState title="Couldn’t load this product." error>
    <button type="button" className="store-link" onClick={() => {
      setRequest({ status: "loading" });
      setAttempt((value) => value + 1);
    }}>Try again</button>
  </StoreState>;
}

export default function ProductDetails() {
  const { productId } = useParams<{ productId: string }>();

  return (
    <div className={pageClass}>
      <BackButton fallbackTo="/products" className="mb-4" />
      {productId && objectId.test(productId) ? (
        <ProductDetailsContent key={productId} productId={productId} />
      ) : (
        <h1 className="store-title">Product not found</h1>
      )}
    </div>
  );
}
