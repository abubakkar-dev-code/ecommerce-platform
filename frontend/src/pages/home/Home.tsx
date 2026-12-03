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
  const more = catalog?.data.slice(4, 8) ?? [];

  return <>
    <Hero />
    <BrandStrip {...brands} />
    <div className="store-container">
      <ProductSection id="new-arrivals" title="New arrivals" retry={products.retry}
        result={catalog ? { data: catalog.data.slice(0, 4) } : products.result && "error" in products.result ? products.result : undefined} />
      <CategoryTiles {...categories} />
      {more.length > 0 && <ProductSection id="more-products" title="More to explore" result={{ data: more }} retry={products.retry} />}
      {catalog && <CustomerRatings products={catalog.data} />}
    </div>
  </>;
}
