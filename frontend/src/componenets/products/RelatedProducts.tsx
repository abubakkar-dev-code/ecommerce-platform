import { useEffect, useState } from "react";
import { FiArrowRight } from "react-icons/fi";
import { Link } from "react-router-dom";
import type { Product } from "../../redux/slices/productSlice";
import productService from "../../services/productService";
import { StoreSkeleton, StoreState } from "../UI/StoreState";
import ProductCard from "./ProductCard";
import ProductGrid from "./ProductGrid";

const visibleProducts = 4;

export default function RelatedProducts({ productId, categoryId }: { productId: string; categoryId: string }) {
  const [result, setResult] = useState<Product[] | "error">();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    productService.getProducts({
      category: categoryId, includeSubcategories: "true", limit: visibleProducts + 1, sort: "newest",
    }, request.signal).then(({ data }) => {
      if (!request.signal.aborted) {
        setResult(data.filter((product) => product._id !== productId).slice(0, visibleProducts));
      }
    }, () => {
      if (!request.signal.aborted) setResult("error");
    });
    return () => request.abort();
  }, [productId, categoryId, attempt]);

  if (Array.isArray(result) && result.length === 0) return null;

  return <section aria-labelledby="related-products-heading" className="mt-10 border-t border-border pt-7 sm:mt-14 sm:pt-9">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 sm:mb-7">
      <h2 id="related-products-heading" className="store-section-title">Related products</h2>
      <Link to={`/products?category=${categoryId}`} className="store-link">Shop this category <FiArrowRight aria-hidden="true" /></Link>
    </div>
    {!result ? <StoreSkeleton label="Loading related products…" count={visibleProducts} />
      : result === "error" ? <StoreState title="Couldn’t load related products." error>
        <button type="button" className="store-link" onClick={() => {
          setResult(undefined);
          setAttempt((value) => value + 1);
        }}>Try again</button>
      </StoreState>
      : <ProductGrid>
        {result.map((product) => <ProductCard key={product._id} product={product} />)}
      </ProductGrid>}
  </section>;
}
