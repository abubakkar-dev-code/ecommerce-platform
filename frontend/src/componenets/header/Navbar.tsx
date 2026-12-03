import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiChevronDown, FiMenu, FiSearch, FiShoppingBag, FiUser, FiX } from "react-icons/fi";
import toast from "react-hot-toast";
import type { RootState } from "../../redux/store";
import { clearCredentials } from "../../redux/slices/authSlice";
import authService from "../../services/authService";
import cartService from "../../services/cartService";
import productService, { type CatalogOption } from "../../services/productService";
import Drawer from "../UI/Drawer";
import CartDrawer from "../cart/CartDrawer";
import { allowsMotion, gsap, useGSAP } from "../../animation/motion";

function closeDisclosureOnEscape(event: KeyboardEvent<HTMLDetailsElement>) {
  const disclosure = event.currentTarget;
  if (event.key !== "Escape" || !disclosure.open) return;
  event.preventDefault();
  disclosure.open = false;
  disclosure.querySelector("summary")?.focus();
}

function closeDisclosureOnBlur(event: FocusEvent<HTMLDetailsElement>) {
  if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
}

export default function Navbar() {
  const userId = useSelector((state: RootState) => state.userInfo.users?._id);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [categories, setCategories] = useState<CatalogOption[]>([]);
  const [badge, setBadge] = useState<{ userId: string; count: number }>();
  const count = badge?.userId === userId ? badge?.count : undefined;
  const home = location.pathname === "/";
  const bag = useRef<HTMLSpanElement>(null);
  const previousCount = useRef<{ userId?: string; count?: number }>({});
  useGSAP(() => {
    const previous = previousCount.current;
    previousCount.current = { userId, count };
    if (!bag.current || !allowsMotion() || userId !== previous.userId || count === undefined || previous.count === undefined || count <= previous.count) return;
    gsap.fromTo(bag.current, { y: -3, scale: 1.12 }, {
      y: 0, scale: 1, duration: 0.25, ease: "power2.out", clearProps: "transform",
    });
  }, { scope: bag, dependencies: [userId, count], revertOnUpdate: true });

  const cartIcon = <span ref={bag} className="relative grid size-11 place-items-center">
    <FiShoppingBag aria-hidden="true" />
    {Boolean(count) && <span aria-hidden="true" className="absolute top-0 right-0 rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">{count}</span>}
  </span>;

  const search = new URLSearchParams(location.search).get("search") ?? "";

  useEffect(() => {
    let active = true;
    productService.getCategories().then(
      (data) => { if (active) setCategories(data.filter((item) => !item.parentCategory)); },
      () => undefined,
    );
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!userId) return;
    let controller: AbortController | undefined;
    const refresh = () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      cartService.getCount(request.signal).then(
        (count) => { if (!request.signal.aborted) setBadge({ userId, count }); },
        () => { if (!request.signal.aborted) setBadge(undefined); },
      );
    };
    refresh();
    window.addEventListener("cart-updated", refresh);
    return () => {
      controller?.abort();
      window.removeEventListener("cart-updated", refresh);
    };
  }, [userId]);

  const logout = async () => {
    setLoggingOut(true);
    try {
      await authService.logout();
      dispatch(clearCredentials());
      navigate("/auth/login");
    } catch {
      toast.error("Could not log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  const accountLinks = <>
    <Link to="/profile">Profile</Link>
    <Link to="/orders">Orders</Link>
    <Link to="/wishList">Wishlist</Link>
    <button type="button" disabled={loggingOut} onClick={() => void logout()} className="text-left text-error">
      {loggingOut ? "Signing out…" : "Sign out"}
    </button>
  </>;

  return <header className="relative z-20 border-b border-border bg-background">
    {home && announcementVisible && <div className="bg-primary text-white">
      <div className="store-container relative flex min-h-9 items-center justify-center px-12 text-center text-xs">
        {userId ? <Link to="/products?sort=newest" className="focus-visible:outline-white hover:underline">Discover the latest arrivals</Link>
          : <Link to="/auth/register" className="focus-visible:outline-white hover:underline">Create an account to save favorites and track orders</Link>}
        <button type="button" className="absolute right-3 grid size-9 place-items-center focus-visible:outline-white" aria-label="Dismiss announcement"
          onClick={() => setAnnouncementVisible(false)}><FiX aria-hidden="true" /></button>
      </div>
    </div>}
    <nav aria-label="Main navigation" className="store-container flex flex-wrap items-center gap-x-3 gap-y-2 py-2 sm:gap-x-5 lg:min-h-19">
      <div className="lg:hidden"><Drawer closeAt={1024} title="Store menu" label={<FiMenu aria-hidden="true" />}>
        <nav aria-label="Mobile navigation" className="grid gap-1 text-sm font-bold [&>a]:min-h-11 [&>a]:border-b [&>a]:border-border [&>a]:py-3 [&>button]:min-h-11">
          <Link to="/products">All products</Link>
          <Link to="/products?sort=newest">New arrivals</Link>
          {home && <a href="#catalog-brands">Brands</a>}
          {categories.map((item) => <Link key={item._id} to={"/products?category=" + item._id}>{item.name}</Link>)}
          {userId ? accountLinks : <><Link to="/auth/login">Sign in</Link><Link to="/auth/register">Create account</Link></>}
        </nav>
      </Drawer></div>
      <Link to="/" className="font-display text-[2rem] leading-none tracking-[-0.07em] sm:text-[2.6rem]">Nexora<span aria-hidden="true" className="text-primary">.</span></Link>
      <div className="hidden items-center gap-4 text-sm font-bold lg:flex xl:gap-6">
        <details key={location.key} className="relative" onKeyDown={closeDisclosureOnEscape} onBlur={closeDisclosureOnBlur}>
          <summary className="flex min-h-11 list-none items-center gap-1">Shop <FiChevronDown aria-hidden="true" /></summary>
          <div className="absolute top-full left-0 grid max-h-84 min-w-49 gap-1 overflow-y-auto rounded-panel border border-border bg-paper p-2 shadow-menu motion-safe:animate-[nav-disclosure-in_160ms_ease-out] [&>a]:p-2 [&>a]:hover:bg-surface">
            <Link to="/products">All products</Link>
            {categories.map((item) => <Link key={item._id} to={"/products?category=" + item._id}>{item.name}</Link>)}
          </div>
        </details>
        <Link to="/products?sort=newest" className="hover:underline">New arrivals</Link>
        <Link to="/#catalog-brands" className="hover:underline">Brands</Link>
      </div>
      <form key={search} role="search" className="order-last flex min-w-0 flex-[1_0_100%] items-center rounded-control border border-border bg-paper lg:order-0 lg:ml-auto lg:flex-[0_1_22rem]"
        onSubmit={(event) => {
          event.preventDefault();
          const term = String(new FormData(event.currentTarget).get("search") ?? "").trim();
          navigate(term ? "/products?" + new URLSearchParams({ search: term }).toString() : "/products");
        }}>
        <input type="search" name="search" aria-label="Search products" placeholder="Search products" maxLength={100} defaultValue={search}
          className="min-h-11 min-w-0 flex-1 rounded-control px-3 py-2 text-sm placeholder:text-muted" />
        <button type="submit" className="store-icon" aria-label="Search catalog"><FiSearch aria-hidden="true" /></button>
      </form>
      <div className="ml-auto flex items-center gap-1 lg:ml-0">
        {userId ? <details key={location.key} className="relative hidden md:block" onKeyDown={closeDisclosureOnEscape} onBlur={closeDisclosureOnBlur}>
          <summary className="store-icon list-none" aria-label="Account"><FiUser aria-hidden="true" /></summary>
          <div className="absolute top-full right-0 grid min-w-40 rounded-panel border border-border bg-paper p-2 text-sm font-bold shadow-menu motion-safe:animate-[nav-disclosure-in_160ms_ease-out] [&>*]:px-2 [&>*]:py-2 [&>*]:hover:bg-surface">{accountLinks}</div>
        </details> : <Link className="store-icon" to="/auth/login" aria-label="Sign in"><FiUser aria-hidden="true" /></Link>}
        {userId ? <CartDrawer key={userId} count={count} icon={cartIcon} />
          : <Link to="/cart" className="store-icon" aria-label="Cart">{cartIcon}</Link>}
      </div>
    </nav>
  </header>;
}
