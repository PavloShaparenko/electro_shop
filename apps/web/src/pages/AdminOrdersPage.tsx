import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import type { AdminOrder, OrderStatus } from "../types/api";
import { QueryState } from "../components/QueryState";
import { formatDate, formatPrice } from "../utils";
import "./../styles/electro-shop.css";
const transitions: Record<OrderStatus, OrderStatus[]> = {
    new: ["confirmed", "cancelled"],
    confirmed: ["assembling", "cancelled"],
    assembling: ["ready", "shipped", "cancelled"],
    ready: ["shipped", "done"],
    shipped: ["done"],
    done: [],
    cancelled: [],
};

export function AdminOrdersPage() {
    const [status, setStatus] = useState("");
    const [notice, setNotice] = useState("");
    const queryClient = useQueryClient();
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    const orders = useQuery({
        queryKey: ["admin-orders", status],
        queryFn: () =>
            api.get<{ items: AdminOrder[] }>(`/admin/orders${query}`),
    });
    const update = useMutation({
        mutationFn: ({ id, toStatus }: { id: number; toStatus: OrderStatus }) =>
            api.patch<{ item: { id: number; status: OrderStatus } }>(
                `/admin/orders/${id}/status`,
                { toStatus },
            ),
        onSuccess: async ({ item }) => {
            setNotice(`Order #${item.id}: status changed to ${item.status}`);
            await queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
        },
        onError: (error: Error) => setNotice(error.message),
    });

    return (
        <section className="page-container admin-page">
            <div className="page-header">
                <div>
                    <span className="eyebrow">STORE MANAGEMENT</span>
                    <h1 className="page-title">Order management</h1>
                    <p className="page-description">
                        Review incoming purchases and move each order through
                        its fulfilment stages.
                    </p>
                </div>
                <div className="admin-page-mark" aria-hidden="true">
                    ES / ADMIN
                </div>
            </div>

            <div className="admin-toolbar">
                <div className="admin-toolbar-copy">
                    <span className="section-kicker">ORDERS OVERVIEW</span>
                    <strong>Manage orders</strong>
                </div>
                <label className="admin-filter-label">
                    <span>Filter by status</span>
                    <select
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                    >
                        <option value="">All statuses</option>
                        {(
                            [
                                "new",
                                "confirmed",
                                "assembling",
                                "ready",
                                "shipped",
                                "done",
                                "cancelled",
                            ] as OrderStatus[]
                        ).map((value) => (
                            <option key={value} value={value}>
                                {value}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <QueryState isLoading={orders.isLoading} error={orders.error}>
                {orders.data?.items.length ? (
                    <div className="admin-orders-list">
                        {orders.data.items.map((order) => (
                            <article
                                className="admin-order-card"
                                key={order.id}
                            >
                                <div className="admin-order-card-header">
                                    <div className="admin-order-reference">
                                        <span className="order-overline">
                                            ORDER REFERENCE
                                        </span>
                                        <h2>{order.number}</h2>
                                        <span className="admin-order-date">
                                            Created{" "}
                                            {formatDate(order.createdAt)}
                                        </span>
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

                                <div className="admin-order-details-grid">
                                    <div className="admin-order-detail">
                                        <span className="admin-detail-label">
                                            CUSTOMER
                                        </span>
                                        <strong>{order.customer.name}</strong>
                                        <span>{order.customer.email}</span>
                                        <span>{order.customer.phone}</span>
                                    </div>
                                    <div className="admin-order-detail">
                                        <span className="admin-detail-label">
                                            FULFILMENT
                                        </span>
                                        <strong>{order.deliveryMethod}</strong>
                                        <span>
                                            Payment: {order.paymentMethod}
                                        </span>
                                    </div>
                                    <div className="admin-order-detail admin-order-total">
                                        <span className="admin-detail-label">
                                            ORDER VALUE
                                        </span>
                                        <strong>
                                            {formatPrice(order.grandTotal)}
                                        </strong>
                                        <span>{order.itemsCount} item(s)</span>
                                    </div>
                                </div>

                                <div className="admin-order-actions">
                                    <div>
                                        <span className="admin-detail-label">
                                            UPDATE STATUS
                                        </span>
                                        <p>
                                            Choose the next available order
                                            stage.
                                        </p>
                                    </div>
                                    <div className="status-actions">
                                        {transitions[order.status].map(
                                            (next) => (
                                                <button
                                                    className={
                                                        next === "cancelled"
                                                            ? "button-danger status-action"
                                                            : "button-secondary status-action"
                                                    }
                                                    key={next}
                                                    type="button"
                                                    disabled={update.isPending}
                                                    onClick={() =>
                                                        update.mutate({
                                                            id: order.id,
                                                            toStatus: next,
                                                        })
                                                    }
                                                >
                                                    {next}
                                                </button>
                                            ),
                                        )}
                                        {!transitions[order.status].length && (
                                            <span className="order-final-state">
                                                This order is complete
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="empty-state admin-empty-state">
                        <span className="empty-state-icon" aria-hidden="true">
                            ▤
                        </span>
                        <h2>No orders found</h2>
                        <p>There are no orders matching the selected status.</p>
                    </div>
                )}
            </QueryState>

            {notice && (
                <p className="notice-banner" role="status">
                    <span className="notice-indicator" aria-hidden="true" />
                    {notice}
                </p>
            )}
        </section>
    );
}
