import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { CustomerOrder } from "../types/api";
import { QueryState } from "../components/QueryState";
import { formatDate, formatPrice } from "../utils";
import "./../styles/electro-shop.css";
interface OrderDetail {
    id: number;
    number: string;
    status: string;
    customer: { name: string; email: string; phone: string };
    deliveryMethod: string;
    deliveryPayload: Record<string, string>;
    paymentMethod: string;
    comment: string | null;
    itemsTotal: number;
    deliveryTotal: number;
    grandTotal: number;
    createdAt: string;
    updatedAt: string;
    items: Array<{
        id: number;
        variantId: number | null;
        productName: string;
        sku: string;
        price: number;
        qty: number;
        lineTotal: number;
    }>;
}

export function AccountOrdersPage() {
    const orders = useQuery({
        queryKey: ["my-orders"],
        queryFn: () => api.get<{ items: CustomerOrder[] }>("/orders"),
    });

    return (
        <section className="page-container account-page">
            <div className="page-header">
                <div>
                    <span className="eyebrow">YOUR ACCOUNT</span>
                    <h1 className="page-title">My orders</h1>
                    <p className="page-description">
                        Track your purchases and open an order to see its
                        details.
                    </p>
                </div>
                <Link className="text-link" to="/catalog">
                    Continue shopping <span aria-hidden="true">→</span>
                </Link>
            </div>

            <QueryState isLoading={orders.isLoading} error={orders.error}>
                {orders.data?.items.length ? (
                    <div className="customer-orders-list">
                        {orders.data.items.map((order) => (
                            <Link
                                className="customer-order-card"
                                key={order.id}
                                to={`/account/orders/${order.id}`}
                            >
                                <div className="customer-order-card-top">
                                    <div className="customer-order-number-wrap">
                                        <span className="order-overline">
                                            ORDER NUMBER
                                        </span>
                                        <strong className="customer-order-number">
                                            {order.number}
                                        </strong>
                                    </div>
                                    <span
                                        className={`status-pill status-${order.status}`}
                                    >
                                        <span
                                            className="status-dot"
                                            aria-hidden="true"
                                        />
                                        {order.status}
                                    </span>
                                </div>
                                <div className="customer-order-card-bottom">
                                    <div className="order-meta-item">
                                        <span>Placed on</span>
                                        <strong>
                                            {formatDate(order.createdAt)}
                                        </strong>
                                    </div>
                                    <div className="order-meta-item">
                                        <span>Items</span>
                                        <strong>{order.itemsCount}</strong>
                                    </div>
                                    <div className="order-meta-item order-meta-total">
                                        <span>Order total</span>
                                        <strong>
                                            {formatPrice(order.grandTotal)}
                                        </strong>
                                    </div>
                                    <span
                                        className="order-card-arrow"
                                        aria-hidden="true"
                                    >
                                        ↗
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="empty-state account-empty-state">
                        <span className="empty-state-icon" aria-hidden="true">
                            ▤
                        </span>
                        <h2>No orders yet</h2>
                        <p>
                            Your purchases will appear here after you place an
                            order.
                        </p>
                        <Link className="button-primary" to="/catalog">
                            Explore the catalog
                        </Link>
                    </div>
                )}
            </QueryState>
        </section>
    );
}

export function AccountOrderDetailPage() {
    const { id = "" } = useParams();
    const order = useQuery({
        queryKey: ["my-order", id],
        queryFn: () =>
            api.get<OrderDetail>(`/orders/${encodeURIComponent(id)}`),
    });

    return (
        <section className="page-container account-page">
            <Link className="back-link" to="/account/orders">
                <span aria-hidden="true">←</span> Back to my orders
            </Link>

            <QueryState isLoading={order.isLoading} error={order.error}>
                {order.data && (
                    <>
                        <div className="page-header order-detail-header">
                            <div>
                                <span className="eyebrow">ORDER DETAILS</span>
                                <h1 className="page-title">
                                    Order {order.data.number}
                                </h1>
                                <p className="page-description">
                                    Placed on {formatDate(order.data.createdAt)}
                                </p>
                            </div>
                            <span
                                className={`status-pill status-${order.data.status}`}
                            >
                                <span
                                    className="status-dot"
                                    aria-hidden="true"
                                />
                                {order.data.status}
                            </span>
                        </div>

                        <div className="order-detail-layout">
                            <section className="order-panel order-items-panel">
                                <div className="panel-heading">
                                    <div>
                                        <span className="section-kicker">
                                            YOUR PURCHASE
                                        </span>
                                        <h2>Items in this order</h2>
                                    </div>
                                    <span className="panel-count">
                                        {order.data.items.length} items
                                    </span>
                                </div>
                                <div className="order-items-list">
                                    {order.data.items.map((item) => (
                                        <div
                                            className="order-item-row"
                                            key={item.id}
                                        >
                                            <div
                                                className="order-item-art"
                                                aria-hidden="true"
                                            >
                                                ES
                                            </div>
                                            <div className="order-item-info">
                                                <strong>
                                                    {item.productName}
                                                </strong>
                                                <span>SKU: {item.sku}</span>
                                                <span>
                                                    {formatPrice(item.price)}{" "}
                                                    <span aria-hidden="true">
                                                        ×
                                                    </span>{" "}
                                                    {item.qty}
                                                </span>
                                            </div>
                                            <strong className="order-item-total">
                                                {formatPrice(item.lineTotal)}
                                            </strong>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <aside className="order-detail-sidebar">
                                <section className="summary-panel order-summary-panel">
                                    <span className="section-kicker">
                                        PAYMENT SUMMARY
                                    </span>
                                    <h2>Order total</h2>
                                    <div className="summary-line">
                                        <span>Products</span>
                                        <strong>
                                            {formatPrice(order.data.itemsTotal)}
                                        </strong>
                                    </div>
                                    <div className="summary-line">
                                        <span>Shipping</span>
                                        <strong>
                                            {formatPrice(
                                                order.data.deliveryTotal,
                                            )}
                                        </strong>
                                    </div>
                                    <div className="summary-divider" />
                                    <div className="summary-line summary-grand-total">
                                        <span>Total</span>
                                        <strong>
                                            {formatPrice(order.data.grandTotal)}
                                        </strong>
                                    </div>
                                    <div className="order-detail-fact">
                                        <span>Payment method</span>
                                        <strong>
                                            {order.data.paymentMethod}
                                        </strong>
                                    </div>
                                </section>

                                <section className="content-panel delivery-panel">
                                    <span className="section-kicker">
                                        DELIVERY
                                    </span>
                                    <h2>Shipping information</h2>
                                    <div className="order-detail-fact">
                                        <span>Method</span>
                                        <strong>
                                            {order.data.deliveryMethod}
                                        </strong>
                                    </div>
                                    <pre className="delivery-payload">
                                        {JSON.stringify(
                                            order.data.deliveryPayload,
                                            null,
                                            2,
                                        )}
                                    </pre>
                                </section>

                                {order.data.comment && (
                                    <section className="content-panel order-comment-panel">
                                        <span className="section-kicker">
                                            ORDER NOTE
                                        </span>
                                        <h2>Comment</h2>
                                        <p>{order.data.comment}</p>
                                    </section>
                                )}
                            </aside>
                        </div>
                    </>
                )}
            </QueryState>
        </section>
    );
}
