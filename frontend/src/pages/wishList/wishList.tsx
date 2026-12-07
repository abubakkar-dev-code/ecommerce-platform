import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import accountService from "../../services/accountService";
import { StoreSkeleton, StoreState } from "../../componenets/UI/StoreState";
import BackButton from "../../componenets/UI/BackButton";
import apiError from "../../services/apiError";
import { FiHeart, FiTrash2 } from "react-icons/fi";

type WishlistData = Awaited<ReturnType<typeof accountService.getWishlist>>;

export default function Wishlist() {
  const [items, setItems] = useState<WishlistData>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(false);

  useEffect(() => {
    const request = new AbortController();
    accountService.getWishlist(request.signal).then(
      (data) => { if (!request.signal.aborted) setItems(data); },
      (failure: unknown) => { if (!request.signal.aborted) setError(apiError(failure, "Could not load your wishlist.")); },
    );
    return () => request.abort();
  }, [attempt]);

  const remove = async (id: string) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await accountService.removeProduct(id);
      setItems((current) => current?.filter((item) => item._id !== id));
    } catch (failure) {
      setError(apiError(failure, "Could not remove this product."));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return <section className="store-page space-y-5">
    <header className="store-page-header">
      <BackButton fallbackTo="/products" />
      <Link to="/profile" className="store-link">Your account</Link>
      <h1 className="store-title">Your wishlist</h1>
    </header>
    {error && <StoreState title={error} error>
      {!items && <button type="button" className="store-link" onClick={() => { setError(""); setAttempt((value) => value + 1); }}>Try again</button>}
    </StoreState>}
    {!items && !error && <StoreSkeleton label="Loading wishlist…" compact />}
    {items?.length === 0 && <p className="store-empty">Your wishlist is empty. <Link to="/products" className="text-primary hover:underline">Browse products</Link></p>}
    <ul className="divide-y divide-border">
      {items?.map((item) => <li key={item._id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
        <span className="store-mark bg-surface text-primary"><FiHeart aria-hidden="true" /></span>
        {item.isActive ? <Link to={`/products/${item._id}`} className="font-semibold hover:text-primary">{item.name}</Link>
          : <p>{item.name} <span className="text-sm text-muted">Unavailable</span></p>}
        <button type="button" disabled={busy} aria-label={`Remove ${item.name}`} onClick={() => void remove(item._id)}
          className="store-icon text-error"><FiTrash2 aria-hidden="true" /></button>
      </li>)}
    </ul>
  </section>;
}
