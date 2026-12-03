import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../redux/store";

export default function RequireAuth() {
  const authenticated = useSelector((state: RootState) => state.userInfo.isAuthenticated);
  const location = useLocation();
  const status = useSelector((state: RootState) => state.userInfo.status);
  const from = location.pathname + location.search + location.hash;
  if (status === "error" && !authenticated) return <section className="store-page">
    <h1 className="store-title">Sign in to continue</h1>
    <p className="mt-4 text-muted">An active session is required to view this page.</p>
    <Link to="/auth/login" state={{ from }} className="store-button mt-5">Sign in</Link>
  </section>;
  return authenticated ? <Outlet /> : <Navigate to="/auth/login" replace state={{ from }} />;
}
