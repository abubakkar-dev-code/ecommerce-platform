import formatPrice from "../../utils/formatPrice";
import { useRef, useState } from "react";
import { isAxiosError } from "axios";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { gsap, useGSAP } from "../../animation/motion";
import type { Product } from "../../redux/slices/productSlice";
import type { RootState } from "../../redux/store";
import cartService from "../../services/cartService";
import productService, { getCatalogAvailability } from "../../services/productService";
import apiError from "../../services/apiError";
import CatalogImage from "./CatalogImage";
import { FiArrowUpRight, FiShoppingBag } from "react-icons/fi";
import Rating from "./Rating";
import StockStatus from "./StockStatus";

export default function ProductCard({ product, brandName, categoryName }: {
  product: Product;
  brandName?: string;
  categoryName?: string;
}) {
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const thumbnail = useRef<HTMLAnchorElement>(null);
  const session = useSelector((state: RootState) => state.userInfo);
  const navigate = useNavigate();

  useGSAP(() => {
    const frame = thumbnail.current;
    const photo = frame?.querySelector("img");
    if (!frame || !photo) return;

    const media = gsap.matchMedia();
    media.add("(any-hover: hover) and (prefers-reduced-motion: no-preference)", () => {
      const zoom = gsap.to(photo, { scale: 1.08, duration: 0.35, ease: "power2.out", paused: true });
      const enter = (event: PointerEvent) => {
        if (event.pointerType !== "touch") zoom.play();
      };
      const leave = () => zoom.reverse();

      frame.addEventListener("pointerenter", enter);
      frame.addEventListener("pointerleave", leave);
      return () => {
        frame.removeEventListener("pointerenter", enter);
        frame.removeEventListener("pointerleave", leave);
      };
    });
    return () => media.revert();
  }, []);

  const variants = (product.variants ?? []).filter((variant) => Number.isFinite(variant.price) && variant.price >= 0);
  const variant = variants.reduce<(typeof variants)[number] | undefined>(
    (lowest, item) => !lowest || item.price < lowest.price ? item : lowest, undefined,
  );
  const availability = variants.map(getCatalogAvailability);
  const soldOut = variants.length > 0 && availability.every((status) => status === "out-of-stock" || status === "unavailable");
  const image = product.images?.[0];
  const originalPrice = variant && typeof variant.comparedAt === "number"
    && Number.isFinite(variant.comparedAt) && variant.comparedAt > variant.price ? variant.comparedAt : undefined;
  const detail = `/products/${product._id}`;
  const signIn = () => navigate("/auth/login", { state: { from: variant ? `${detail}?variant=${encodeURIComponent(variant._id)}` : detail } });

  const add = async () => {
    if (!variant || soldOut || pending.current || session.status === "checking") return;
    if ((product.variants?.length ?? 0) > 1) {
      navigate(detail);
      return;
    }
    if (!session.isAuthenticated) {
      signIn();
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      if (!await productService.getVariantAvailability(variant._id)) {
        toast.error("This variant is out of stock.");
        return;
      }
      await cartService.addItem(product._id, variant._id, 1);
      toast.success("Added to cart");
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) {
        signIn();
      } else {
        toast.error(apiError(error, "Could not add this item to your cart."));
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return <article className="flex h-full min-w-0 flex-col">
    <Link ref={thumbnail} to={detail} aria-label={"View " + product.name} className="catalog-media relative block">
      <CatalogImage src={image?.primaryImage?.trim() || image?.thumbnails?.find((photo) => photo.url?.trim())?.url}
        alt="" className="aspect-square w-full object-contain p-3 sm:p-6" />
      {originalPrice !== undefined && <span className="absolute top-2 left-2 rounded-control bg-mint px-2 py-1 text-xs font-semibold text-ink sm:top-3 sm:left-3">Offer</span>}
    </Link>
    <div className="flex-1 space-y-1 py-3 sm:py-4">
      {(product.brandDetails?.name || brandName || categoryName) && <p className="text-xs break-words text-muted">
        {[product.brandDetails?.name ?? brandName, categoryName].filter(Boolean).join(" / ")}
      </p>}
      <h3 className="break-words text-sm leading-tight font-bold sm:text-lg">
        <Link to={detail} className="hover:text-primary hover:underline">{product.name}</Link>
      </h3>
      <p className="flex flex-wrap items-baseline gap-x-2 break-words text-sm font-bold tabular-nums sm:text-base">
        {variant ? <>{variants.length > 1 && "From "}{formatPrice(variant.price)}
          {originalPrice !== undefined && <del className="text-xs font-normal text-muted">{formatPrice(originalPrice)}</del>}
        </> : "Pricing unavailable"}
      </p>
      {typeof product.rating === "number" && product.rating > 0 && product.rating <= 5 && <Rating value={product.rating} />}
      {availability.includes("in-stock") && <StockStatus availability="in-stock" />}
      {!product.variants?.length && <p className="text-xs text-muted">No purchasable variants</p>}
      {soldOut && <p className="text-xs text-muted">{availability.every((status) => status === "unavailable") ? "Inventory unavailable" : "Out of stock"}
        {" · "}<Link to={detail} className="font-bold text-primary underline">Check stock</Link>
      </p>}
    </div>
    <button type="button" onClick={() => void add()} disabled={!variant || soldOut || busy || session.status === "checking"}
      className="store-secondary w-full px-2 text-xs sm:w-fit sm:px-3 sm:text-sm">
      {(product.variants?.length ?? 0) > 1 ? <FiArrowUpRight className="hidden sm:block" aria-hidden="true" /> : <FiShoppingBag className="hidden sm:block" aria-hidden="true" />}
      {busy ? "Adding…" : (product.variants?.length ?? 0) > 1 ? "Choose options" : "Add to cart"}
    </button>
  </article>;
}
