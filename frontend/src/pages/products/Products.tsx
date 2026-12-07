import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Pagination from "../../componenets/products/Pagination";
import ProductCard from "../../componenets/products/ProductCard";
import ProductGrid from "../../componenets/products/ProductGrid";
import Breadcrumbs from "../../componenets/UI/Breadcrumbs";
import type { Product } from "../../redux/slices/productSlice";
import productService, { type CatalogOption, type CatalogPagination } from "../../services/productService";
import apiError from "../../services/apiError";
import { StoreSkeleton, StoreState } from "../../componenets/UI/StoreState";
import Drawer from "../../componenets/UI/Drawer";
import BackButton from "../../componenets/UI/BackButton";
import { FiSliders } from "react-icons/fi";

const limit = 9;
const sorts = [
  ["newest", "Newest"], ["oldest", "Oldest"], ["price-asc", "Price, low to high"], ["price-desc", "Price, high to low"],
];
const objectId = /^[a-f\d]{24}$/i;
const validPrice = /^\d+(?:\.\d{1,2})?$/;

type Result = { key: string; data: Product[]; pagination: CatalogPagination; brandIds?: string[] } | { key: string; error: string };
type Options = { categories: CatalogOption[]; brands: CatalogOption[] };

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState<Result>();
  const [options, setOptions] = useState<Options>();
  const [optionError, setOptionError] = useState(false);
  const [children, setChildren] = useState<{ category: string; data: CatalogOption[] }>();
  const [attempt, setAttempt] = useState(0);
  const selected = params.get("category") || "";
  const category = objectId.test(selected) ? selected : "";
  const brandParam = params.get("brand") || "";
  const brand = objectId.test(brandParam) ? brandParam : "";
  const search = params.get("search")?.trim().slice(0, 100) || "";
  const minimum = params.get("minPrice") || "";
  const maximum = params.get("maxPrice") || "";
  const minPrice = validPrice.test(minimum) && Number(minimum) <= 1e9 ? minimum : "";
  const maxPrice = validPrice.test(maximum) && Number(maximum) <= 1e9 ? maximum : "";
  const sort = sorts.find(([value]) => value === params.get("sort"))?.[0] || "newest";
  const rawPage = params.get("page") || "";
  const currentPage = /^[1-9]\d*$/.test(rawPage) && Number(rawPage) <= 10_000 ? Number(rawPage) : 1;
  const requestKey = JSON.stringify([category, brand, search, minPrice, maxPrice, sort, currentPage, attempt]);
  const current = result?.key === requestKey ? result : undefined;
  const categoryInfo = options?.categories.find((item) => item._id === category);
  const parentCategory = options?.categories.find((item) => item._id === categoryInfo?.parentCategory);
  const title = search ? "Search results" : categoryInfo?.name ?? "All products";
  const slug = categoryInfo?.slug;
  const childOptions = children?.category === category ? children.data
    : options?.categories.filter((item) => item.parentCategory === category);
  const products = current && "data" in current ? current.data : [];
  const pagination = current && "pagination" in current ? current.pagination : undefined;
  const relevantBrands = current && "data" in current ? current.brandIds : undefined;
  const error = current && "error" in current ? current.error : undefined;

  useEffect(() => {
    let active = true;
    Promise.all([productService.getCategories(), productService.getBrands()]).then(
      ([categories, brands]) => { if (active) setOptions({ categories, brands }); },
      () => { if (active) setOptionError(true); },
    );
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    productService.getSubcategories(slug).then(
      (data) => { if (active) setChildren({ category, data }); },
      () => { /* The active category list already contains parent relationships. */ },
    );
    return () => { active = false; };
  }, [category, slug]);

  useEffect(() => {
    const controller = new AbortController();
    productService.getProducts({
      page: currentPage, limit, sort, category: category || undefined, brand: brand || undefined,
      includeSubcategories: category ? "true" : undefined,
      search: search || undefined, minPrice: minPrice || undefined, maxPrice: maxPrice || undefined,
    }, controller.signal).then(
      (response) => { if (!controller.signal.aborted) setResult({ key: requestKey, ...response }); },
      (failure: unknown) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, error: apiError(failure, "Could not load products.") });
      },
    );
    return () => controller.abort();
  }, [requestKey, currentPage, sort, category, brand, search, minPrice, maxPrice]);

  const change = (values: Record<string, string>) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  };

  const fieldClass = "store-input";
  const filterCount = [category, brand, minPrice || maxPrice].filter(Boolean).length;

  const filterControls = <>
          {optionError && <p role="alert" className="text-sm text-error">Some filters could not be loaded.</p>}
          {!options && !optionError && <p role="status" className="text-sm text-muted">Loading filters...</p>}
          <label className="grid gap-1 text-sm font-semibold">Category
            <select aria-label="Category" className={fieldClass} value={category} onChange={(event) => change({ category: event.target.value, brand: "" })}>
              <option value="">All categories</option>
              {options?.categories.filter((item) => !item.parentCategory || item._id === category)
                .map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">Brand
            <select aria-label="Brand" className={fieldClass} value={brand} onChange={(event) => change({ brand: event.target.value })}>
              <option value="">All brands</option>
              {options?.brands.filter((item) => !relevantBrands || relevantBrands.includes(item._id) || item._id === brand).map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
            </select>
          </label>
          <form key={JSON.stringify([minPrice, maxPrice])} className="grid gap-3" onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const min = String(data.get("minPrice"));
            const max = String(data.get("maxPrice"));
            const maximumInput = event.currentTarget.elements.namedItem("maxPrice") as HTMLInputElement;
            if (min && max && Number(min) > Number(max)) {
              maximumInput.setCustomValidity("Maximum price must be at least the minimum price.");
              maximumInput.reportValidity();
              return;
            }
            change({ minPrice: min ? String(Number(min)) : "", maxPrice: max ? String(Number(max)) : "" });
          }}>
            <div className="grid grid-cols-2 gap-2" onChange={(event) => {
              const field = event.currentTarget.querySelector<HTMLInputElement>('[name="maxPrice"]');
              field?.setCustomValidity("");
            }}>
              <label className="grid gap-1 text-sm font-semibold">Min price
                <input name="minPrice" defaultValue={minPrice} className={fieldClass} type="number" min="0" max="1000000000" step="0.01" />
              </label>
              <label className="grid gap-1 text-sm font-semibold">Max price
                <input name="maxPrice" defaultValue={maxPrice} className={fieldClass} type="number" min="0" max="1000000000" step="0.01" />
              </label>
            </div>
            <button className="store-button">Apply price range</button>
          </form>
          <Link to="/products" className="text-center text-sm font-semibold text-primary hover:underline">Clear filters</Link>
  </>;

  return (
    <div className="store-page">
      {(filterCount > 0 || search || sorts.some(([value]) => value === params.get("sort"))) && (
        <BackButton fallbackTo="/products" className="mb-4" />
      )}
      <header className="store-page-header rounded-panel border-0 bg-surface px-5 pt-6 sm:px-9 sm:pt-8">
      <Breadcrumbs current={title} links={[
        { to: "/", label: "Home" },
        ...(search || categoryInfo ? [{ to: "/products", label: "All products" }] : []),
        ...(categoryInfo?.parentCategory ? [{
          to: `/products?category=${categoryInfo.parentCategory}`,
          label: parentCategory?.name ?? "Parent category",
        }] : []),
      ]} />
      <h1 className="store-title">{title}</h1>
      {search && <p className="wrap-anywhere text-muted">Results for “{search}”</p>}
      {!!childOptions?.length && (
        <nav aria-label="Subcategories" className="mt-4 flex flex-wrap gap-2">
          {childOptions.map((item) => <button key={item._id} type="button" onClick={() => change({ category: item._id, brand: "" })}
            className="store-secondary">{item.name}</button>)}
        </nav>
      )}
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] xl:gap-9">
        <aside className="hidden gap-5 border-r border-border pr-5 lg:sticky lg:top-6 lg:grid" aria-label="Product filters">
          <h2 className="flex items-center gap-2 text-lg font-bold"><FiSliders aria-hidden="true" /> Filters</h2>
          {filterControls}
        </aside>
        <section aria-labelledby="catalog-results">
          <h2 id="catalog-results" className="sr-only">Catalog results</h2>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <p aria-live="polite" className="w-full text-sm font-semibold text-muted sm:w-auto">{pagination ? `${pagination.totalProducts} ${pagination.totalProducts === 1 ? "product" : "products"}` : ""}</p>
            <div className="lg:hidden">
              <Drawer closeAt={1024} title="Product filters" label={<FiSliders aria-hidden="true" />}
                triggerText={filterCount ? `Filters (${filterCount})` : "Filters"}>
                <div className="grid gap-4">{filterControls}</div>
                <form method="dialog" className="mt-5"><button className="store-button w-full">Show products</button></form>
              </Drawer>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold">Sort
              <select aria-label="Sort" className={fieldClass} value={sort} onChange={(event) => change({ sort: event.target.value })}>
                {sorts.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </select>
            </label>
          </div>
          {!current && <StoreSkeleton label="Loading products…" count={4} />}
          {error && <StoreState title={error} error>
            <button type="button" className="store-link" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
          </StoreState>}
          {pagination && !products.length && <div className="store-empty">
            <p>{pagination.totalProducts ? "No products on this page." : "No products match these filters."}</p>
            {currentPage > 1 && <button type="button" onClick={() => change({})}
              className="mt-2 text-sm font-semibold text-primary hover:underline">Back to the first page</button>}
          </div>}
          <ProductGrid columns={3} busy={!current}>
            {products.map((product) => <ProductCard key={product._id} product={product}
              brandName={options?.brands.find((item) => item._id === product.brand)?.name}
              categoryName={options?.categories.find((item) => item._id === product.category)?.name} />)}
          </ProductGrid>
          {pagination && pagination.totalPages > 1 && <div className="mt-8 flex justify-center">
            <Pagination currentPage={Math.min(currentPage, pagination.totalPages)} totalPages={Math.min(10000, pagination.totalPages)}
              onPageChange={(page) => change({ page: String(page) })} />
          </div>}
        </section>
      </div>
    </div>
  );
}
