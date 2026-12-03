import { useRef } from "react";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import { Link } from "react-router-dom";
import useEntrance from "../../animation/useEntrance";
import type { Product } from "../../redux/slices/productSlice";
import type { CatalogOption } from "../../services/productService";
import ProductCard from "../products/ProductCard";
import Rating from "../products/Rating";
import { StoreSkeleton, StoreState } from "../UI/StoreState";

export type LoadResult<T> = { data: T } | { error: true };

export function BrandStrip({ result, retry }: { result?: LoadResult<CatalogOption[]>; retry: () => void }) {
  return <section id="catalog-brands" aria-labelledby="brand-heading" className="store-container mt-6 sm:mt-8">
    <div className="border-y border-border py-3 sm:flex sm:items-center sm:gap-7">
      <h2 id="brand-heading" className="store-label shrink-0">Shop by brand</h2>
      {!result ? <div role="status" className="store-skeleton mt-2 h-9 w-full sm:mt-0"><span className="sr-only">Loading brands…</span></div>
        : "error" in result ? <LoadError message="Brands could not be loaded." retry={retry} />
        : result.data.length === 0 ? <p className="py-3 text-sm text-muted">No brands are available yet.</p>
        : <ul className="flex flex-1 flex-wrap items-baseline gap-x-5 sm:justify-evenly">
          {result.data.slice(0, 5).map((brand) => <li key={brand._id} className="min-w-0">
            <Link to={"/products?brand=" + brand._id} className="inline-flex min-h-11 items-center gap-1.5 break-words font-display text-xl tracking-tight underline-offset-4 hover:underline lg:text-2xl">
              {brand.name}
            </Link>
          </li>)}
        </ul>}
    </div>
  </section>;
}

export function ProductSection({ id, title, result, retry }: {
  id: string;
  title: string;
  result?: LoadResult<Product[]>;
  retry: () => void;
}) {
  const section = useRef<HTMLElement>(null);
  const ready = Boolean(result && "data" in result && result.data.length);
  useEntrance(section, { ready, onScroll: true });

  return <section ref={section} id={id} aria-labelledby={id + "-heading"} className="py-9 sm:py-12 lg:py-16">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 sm:mb-7">
      <h2 data-motion-enter id={id + "-heading"} className="store-section-title">{title}</h2>
      <Link to="/products?sort=newest" className="store-link">View all products <FiArrowUpRight aria-hidden="true" /></Link>
    </div>
    {!result ? <StoreSkeleton label="Loading products…" count={4} />
      : "error" in result ? <LoadError message="Products could not be loaded." retry={retry} />
      : result.data.length === 0 ? <StoreState title="No products are available yet." />
      : <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
        {result.data.map((product) => <div key={product._id} data-motion-enter><ProductCard product={product} /></div>)}
      </div>}
  </section>;
}

export function CategoryTiles({ result, retry }: { result?: LoadResult<CatalogOption[]>; retry: () => void }) {
  const section = useRef<HTMLElement>(null);
  const ready = Boolean(result && "data" in result && result.data.length);
  useEntrance(section, { ready, onScroll: true });

  return <section ref={section} aria-labelledby="home-categories" className="grid gap-5 rounded-panel bg-surface p-5 sm:p-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10 lg:p-10">
    <div>
      <h2 data-motion-enter id="home-categories" className="store-section-title">Browse by category</h2>
      <Link to="/products" className="store-link mt-2">See the full catalog <FiArrowUpRight aria-hidden="true" /></Link>
    </div>
    {!result ? <StoreSkeleton label="Loading categories…" count={2} compact />
      : "error" in result ? <LoadError message="Categories could not be loaded." retry={retry} />
      : result.data.length === 0 ? <StoreState title="No categories are available yet." />
      : <ul className="divide-y divide-border border-y border-border">
        {result.data.slice(0, 4).map((category) => <li key={category._id} data-motion-enter>
          <Link to={"/products?category=" + category._id}
            className="group flex min-h-14 items-center justify-between gap-3 py-2 font-display text-xl tracking-tight hover:text-primary sm:text-2xl">
            <span className="min-w-0 break-words">{category.name}</span>
            <FiArrowUpRight className="shrink-0 text-base transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </Link>
        </li>)}
      </ul>}
  </section>;
}

export function CustomerRatings({ products }: { products: Product[] }) {
  const track = useRef<HTMLUListElement>(null);
  const rated = products.filter((product) => typeof product.rating === "number" && product.rating > 0 && product.rating <= 5);
  if (!rated.length) return null;

  const move = (direction: number) => {
    const card = track.current?.firstElementChild;
    if (card) track.current?.scrollBy({ left: direction * (card.getBoundingClientRect().width + 20) });
  };

  return <section aria-labelledby="home-ratings" className="py-9 sm:py-12">
    <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
      <h2 id="home-ratings" className="store-section-title">Customer ratings</h2>
      {rated.length > 1 && <div className="flex gap-1">
        <button type="button" className="store-icon" aria-label="Previous ratings" onClick={() => move(-1)}><FiArrowLeft aria-hidden="true" /></button>
        <button type="button" className="store-icon" aria-label="Next ratings" onClick={() => move(1)}><FiArrowRight aria-hidden="true" /></button>
      </div>}
    </div>
    <ul ref={track} className="mt-4 flex snap-x gap-5 overflow-x-auto p-1">
      {rated.map((product) => <li key={product._id} className="store-panel w-[min(85%,25rem)] shrink-0 snap-start">
        <Rating value={product.rating ?? 0} />
        <Link to={"/products/" + product._id} className="mt-3 block break-words font-bold hover:underline">{product.name}</Link>
        {typeof product.reviews === "number" && product.reviews > 0 && (
          <p className="mt-2 text-sm text-muted">{product.reviews} {product.reviews === 1 ? "review" : "reviews"}</p>
        )}
      </li>)}
    </ul>
  </section>;
}

function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return <StoreState title={message} error>
    <button type="button" onClick={retry} className="store-link">Try again</button>
  </StoreState>;
}
