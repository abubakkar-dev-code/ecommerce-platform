import { useRef } from "react";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiLayers } from "react-icons/fi";
import { Link } from "react-router-dom";
import type { Product } from "../../redux/slices/productSlice";
import type { CatalogOption } from "../../services/productService";
import ProductCard from "../products/ProductCard";
import ProductGrid from "../products/ProductGrid";
import CatalogImage from "../products/CatalogImage";
import Rating from "../products/Rating";
import { StoreSkeleton, StoreState } from "../UI/StoreState";

export type LoadResult<T> = { data: T } | { error: true };

export function BrandStrip({ result, retry }: { result?: LoadResult<CatalogOption[]>; retry: () => void }) {
  return <section id="catalog-brands" aria-labelledby="brand-heading" className="my-10 sm:my-14">
    <div className="border-y border-border py-4 sm:flex sm:items-center sm:gap-7">
      <h2 id="brand-heading" className="flex shrink-0 items-center gap-2 text-sm font-semibold"><FiLayers aria-hidden="true" /> Shop by brand</h2>
      {!result ? <div role="status" className="store-skeleton mt-2 h-9 w-full sm:mt-0"><span className="sr-only">Loading brands…</span></div>
        : "error" in result ? <LoadError message="Brands could not be loaded." retry={retry} />
        : result.data.length === 0 ? <p className="py-3 text-sm text-muted">No brands are available yet.</p>
        : <ul className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-5 sm:justify-evenly">
          {result.data.map((brand) => <li key={brand._id} className="min-w-0">
            <Link to={"/products?brand=" + brand._id} className="inline-flex min-h-11 items-center text-lg font-bold tracking-tight wrap-anywhere underline-offset-4 hover:underline lg:text-xl">
              {brand.name}
            </Link>
          </li>)}
        </ul>}
    </div>
  </section>;
}

export function ProductSection({ id, title, result, retry, to = "/products" }: {
  id: string;
  title: string;
  result?: LoadResult<Product[]>;
  retry: () => void;
  to?: string;
}) {
  return <section id={id} aria-labelledby={id + "-heading"} className="py-9 sm:py-12 lg:py-14">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 sm:mb-7">
      <h2 id={id + "-heading"} className="store-section-title">{title}</h2>
      <Link to={to} className="store-link">View all products <FiArrowRight aria-hidden="true" /></Link>
    </div>
    {!result ? <StoreSkeleton label="Loading products…" count={4} />
      : "error" in result ? <LoadError message="Products could not be loaded." retry={retry} />
      : result.data.length === 0 ? <StoreState title="No products are available yet." />
      : <ProductGrid>
        {result.data.map((product) => <ProductCard key={product._id} product={product} />)}
      </ProductGrid>}
  </section>;
}

export function CategoryTiles({ result, retry }: { result?: LoadResult<CatalogOption[]>; retry: () => void }) {
  return <section aria-labelledby="home-categories" className="rounded-panel bg-surface p-4 sm:p-7 lg:p-8">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4">
      <h2 id="home-categories" className="store-section-title">Shop by category</h2>
      <Link to="/products" className="store-link">See the full catalog <FiArrowRight aria-hidden="true" /></Link>
    </div>
    {!result ? <StoreSkeleton label="Loading categories…" count={2} compact />
      : "error" in result ? <LoadError message="Categories could not be loaded." retry={retry} />
      : result.data.length === 0 ? <StoreState title="No categories are available yet." />
      : <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {result.data.slice(0, 4).map((category) => <li key={category._id} className="min-w-0">
          <Link to={"/products?category=" + category._id} className="group flex h-full flex-col overflow-hidden rounded-control bg-paper">
            {category.image && <CatalogImage src={category.image} alt="" className="aspect-[5/3] w-full bg-background object-cover" />}
            <span className="flex flex-1 items-center justify-between gap-2 p-3 font-semibold group-hover:text-primary sm:p-4">
              <span className="min-w-0 break-words">{category.name}</span><FiArrowUpRight className="shrink-0" aria-hidden="true" />
            </span>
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
    <ul ref={track} className="relative mt-4 flex snap-x gap-5 overflow-x-auto p-1">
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
