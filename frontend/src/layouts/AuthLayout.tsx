import { Outlet, useMatch } from "react-router-dom";
import BackButton from "../componenets/UI/BackButton";
import Wordmark from "../componenets/UI/Wordmark";

export default function AuthLayout() {
  const isLogin = useMatch("/auth/login");

  return <main className="grid min-h-dvh bg-background lg:grid-cols-[1fr_0.9fr]">
    <div className="flex min-w-0 flex-col">
      <header className="flex min-h-18 flex-wrap items-center justify-between gap-x-4 border-b border-border bg-paper px-5 sm:px-9">
        <Wordmark />
        <BackButton fallbackTo={isLogin ? "/products" : "/auth/login"} />
      </header>
      <div className="grid flex-1 content-center px-5 py-8 sm:px-10"><Outlet /></div>
    </div>
    <aside aria-hidden="true" className="relative hidden min-h-dvh overflow-hidden bg-ink lg:block">
      <img src="/homepage/electronics-studio.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
    </aside>
  </main>;
}
