import { lazy, Suspense } from "react";
import { Link, Navigate, Routes, Route } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout";
import MainLayout from "../layouts/MainLayout";
import Home from "../pages/home/Home";
import { StoreSkeleton } from "../componenets/UI/StoreState";
import BackButton from "../componenets/UI/BackButton";
import RequireAuth from "../componenets/auth/RequireAuth";
import ChatLayout from "../layouts/ChatLayout";
import ChatInterface from "../pages/assistant/ChatInterface";
import ConversionPage from "../pages/assistant/ConversionPage";

const Register = lazy(() => import("../pages/auth/Register"));
const Login = lazy(() => import("../pages/auth/Login"));
const VerifyEmail = lazy(() => import("../pages/auth/VerifyEmail"));
const ForgotPassword = lazy(() =>
  import("../pages/auth/PasswordRecovery").then((module) => ({
    default: module.ForgotPassword,
  })),
);
const ResetPassword = lazy(() =>
  import("../pages/auth/PasswordRecovery").then((module) => ({
    default: module.ResetPassword,
  })),
);
const Products = lazy(() => import("../pages/products/Products"));
const ProductDetails = lazy(() => import("../pages/products/ProductDetails"));
const Cart = lazy(() => import("../pages/cart/Cart"));
const Checkout = lazy(() => import("../pages/checkout/Checkout"));
const Wishlist = lazy(() => import("../pages/wishList/wishList"));
const Orders = lazy(() =>
  import("../pages/orders/Orders").then((module) => ({
    default: module.Orders,
  })),
);
const OrderDetails = lazy(() => import("../pages/orders/OrderDetails"));
const Profile = lazy(() => import("../pages/profile/Profile"));

export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="store-page">
          <StoreSkeleton label="Loading page…" compact />
        </div>
      }
    >
      <Routes>
        <Route path="/auth" element={<AuthLayout />}>
          <Route index element={<Navigate to="/auth/login" replace />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
        </Route>
        <Route element={<AuthLayout />}>
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
        </Route>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:productId" element={<ProductDetails />} />
          <Route element={<RequireAuth />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/wishList" element={<Wishlist />} />
            <Route path="orders" element={<Orders />} />
            <Route path="order-details/:orderId" element={<OrderDetails />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route
            path="*"
            element={
              <section className="store-page">
                <BackButton fallbackTo="/products" className="mb-4" />
                <div className="max-w-xl border-y border-border py-10 sm:py-16">
                  <p className="store-label mb-3">Error 404</p>
                  <h1 className="store-title">Page not found</h1>
                  <p className="mt-4 text-muted">
                    The page may have moved or the link may be out of date.
                  </p>
                  <Link to="/products" className="store-button mt-6">
                    Browse the store
                  </Link>
                </div>
              </section>
            }
          />
        </Route>
        <Route path="/assistant" element={<ChatLayout />}>
          <Route index element={<ChatInterface />} />
          <Route path="conversations/:conversationId" element={<ConversionPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
