import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../componenets/header/Navbar";
import Footer from "../componenets/footer/Footer";

export default function MainLayout() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return <div className="flex min-h-dvh flex-col">
    <a href="#main-content" className="store-button sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Skip to main content</a>
    <Navbar />
    <main id="main-content" className="min-w-0 flex-1" tabIndex={-1}><Outlet /></main>
    <Footer />
  </div>;
}
