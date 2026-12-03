import { Link } from "react-router-dom";
import { FiArrowUpRight } from "react-icons/fi";

export default function Footer() {
  return <footer className="mt-12 bg-ink text-white sm:mt-16">
    <div className="store-container">
      <div className="grid gap-8 py-10 sm:grid-cols-[1.4fr_1fr_1fr] sm:py-14">
        <div>
          <Link to="/" className="inline-block font-display text-5xl tracking-tight focus-visible:outline-white">Nexora</Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/75">Electronics, from everyday devices to your next home upgrade.</p>
        </div>
        <nav aria-label="Footer shopping" className="grid content-start gap-3 text-sm text-white/85">
          <h2 className="font-bold text-white">Shop</h2>
          <Link className="flex items-center gap-2 hover:underline focus-visible:outline-white" to="/products">All products <FiArrowUpRight aria-hidden="true" /></Link>
          <Link className="hover:underline focus-visible:outline-white" to="/products?sort=newest">New arrivals</Link>
          <Link className="hover:underline focus-visible:outline-white" to="/cart">Shopping bag</Link>
        </nav>
        <nav aria-label="Footer account" className="grid content-start gap-3 text-sm text-white/85">
          <h2 className="font-bold text-white">Account</h2>
          <Link className="hover:underline focus-visible:outline-white" to="/profile">Your account</Link>
          <Link className="hover:underline focus-visible:outline-white" to="/wishList">Wishlist</Link>
          <Link className="hover:underline focus-visible:outline-white" to="/orders">Orders</Link>
        </nav>
      </div>
      <div className="border-t border-white/20 py-5 text-xs text-white/70">© {new Date().getFullYear()} Nexora</div>
    </div>
  </footer>;
}
