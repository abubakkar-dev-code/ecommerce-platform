import { Link, Outlet } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

export default function AuthLayout() {
  return <main className="grid min-h-dvh lg:grid-cols-2">
    <div className="flex min-w-0 flex-col">
      <header className="flex min-h-18 flex-wrap items-center justify-between gap-x-4 border-b border-border px-5 sm:px-9">
        <Link to="/" className="font-display text-3xl tracking-tight">Nexora</Link>
        <Link to="/products" className="store-link"><FiArrowLeft aria-hidden="true" /> Store</Link>
      </header>
      <div className="grid flex-1 content-center px-5 py-8 sm:px-10"><Outlet /></div>
    </div>
    <aside aria-hidden="true" className="relative hidden min-h-dvh overflow-hidden bg-ink lg:block">
      <img src="/auth-tech-studio.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
    </aside>
  </main>;
}
