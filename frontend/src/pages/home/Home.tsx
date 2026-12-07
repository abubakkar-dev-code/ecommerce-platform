import { useEffect, useState } from "react";
import Hero from "../../componenets/hero/Hero";
import { BrandStrip, CategoryTiles, CustomerRatings, ProductSection, type LoadResult } from "../../componenets/home/HomeSections";
import productService from "../../services/productService";

const getProducts = (signal: AbortSignal) => productService.getProducts({ limit: 8, sort: "newest" }, signal);
const getCategories = async () => (await productService.getCategories()).filter((category) => !category.parentCategory);

function useHomepageData<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [result, setResult] = useState<LoadResult<T>>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ data }); },
      () => { if (!controller.signal.aborted) setResult({ error: true }); },
    );
    return () => controller.abort();
  }, [load, attempt]);

  return { result, retry: () => {
    setResult(undefined);
    setAttempt((current) => current + 1);
  } };
}

export default function Home() {
  const products = useHomepageData(getProducts);
  const brands = useHomepageData(productService.getBrands);
  const categories = useHomepageData(getCategories);
  const catalog = products.result && "data" in products.result ? products.result.data : undefined;
  const featured = catalog?.data.slice(4, 8).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)) ?? [];

  return <>
    <Hero />
    <div className="store-container">
      <ProductSection id="new-arrivals" title="New arrivals" to="/products?sort=newest" retry={products.retry}
        result={catalog ? { data: catalog.data.slice(0, 4) } : products.result && "error" in products.result ? products.result : undefined} />
      <CategoryTiles {...categories} />
      <BrandStrip {...brands} />
      {featured.length > 0 && <ProductSection id="featured-products" title="Featured products" result={{ data: featured }} retry={products.retry} />}
      {catalog && <CustomerRatings products={catalog.data} />}
    </div>
  </>;
}
