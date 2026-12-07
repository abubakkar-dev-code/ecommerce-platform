import formatPrice from "../../utils/formatPrice";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import accountService, { type Order } from "../../services/accountService";
import apiError from "../../services/apiError";
import { FiArrowUpRight } from "react-icons/fi";
import { StoreSkeleton, StoreState } from "../../componenets/UI/StoreState";
import OrderStatus from "../../componenets/UI/OrderStatus";
import BackButton from "../../componenets/UI/BackButton";

export function Orders() {
  const [orders, setOrders] = useState<Order[]>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    accountService.getOrders(request.signal).then(
      (data) => { if (!request.signal.aborted) setOrders(data.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))); },
      (failure: unknown) => { if (!request.signal.aborted) setError(apiError(failure, "Could not load orders.")); },
    );
    return () => request.abort();
  }, [attempt]);

  return (
    <section className="store-page space-y-5">
      <header className="store-page-header">
        <BackButton fallbackTo="/profile" />
        <h1 className="store-title">Your orders</h1>
      </header>
      {error ? <StoreState title={error} error>
        <button type="button" className="store-link" onClick={() => {
          setError("");
          setAttempt((value) => value + 1);
        }}>Try again</button>
      </StoreState> : !orders ? <StoreSkeleton label="Loading orders…" compact />
         : !orders.length ? <p className="store-empty">You have no orders yet. <Link to="/products" className="text-primary hover:underline">Browse products</Link></p>
        : <ul className="divide-y divide-border rounded-panel border border-border">
          {orders.map((order) => <li key={order._id}>
            <Link to={`/order-details/${order._id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-5 hover:bg-surface hover:text-primary sm:grid-cols-[1fr_1fr_auto] sm:gap-6 sm:px-6">
              <div>
                <p className="font-semibold">Order {order._id.slice(-8).toUpperCase()}</p>
                <p className="text-sm text-muted">{new Date(order.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
              <div className="col-span-2 row-start-2 flex flex-wrap gap-2 sm:col-span-1 sm:row-start-auto"><OrderStatus status={order.orderStatus} /><OrderStatus status={order.paymentStatus} label="Payment" /></div>
              <p className="flex items-center gap-2 font-bold tabular-nums">{formatPrice(order.totalAmount)} <FiArrowUpRight aria-hidden="true" /></p>
            </Link>
          </li>)}
        </ul>}
    </section>
  );
}
