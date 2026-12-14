import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { CartResponse } from "../types/api";
import { QueryState } from "../components/QueryState";
import { formatPrice } from "../utils";
import "./../styles/electro-shop.css";
export function CartPage() {
    const queryClient = useQueryClient();
    const { isLoading } = useAuth();
    const cart = useQuery({
        queryKey: ["cart"],
        queryFn: () => api.get<CartResponse>("/cart"),
        enabled: !isLoading,
    });
    const update = useMutation({
        mutationFn: ({ id, qty }: { id: number; qty: number }) =>
            api.patch<CartResponse>(`/cart/items/${id}`, { qty }),
        onSuccess: (data) => queryClient.setQueryData(["cart"], data),
    });
    const remove = useMutation({
        mutationFn: (id: number) =>
            api.delete<CartResponse>(`/cart/items/${id}`),
        onSuccess: (data) => queryClient.setQueryData(["cart"], data),
    });

    if (isLoading) {
        return (
            <div className="query-state query-state-loading">
                <span className="loading-spinner" />
                Checking your session...
            </div>
        );
    }
    const items = cart.data?.items ?? [];
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);

    return (
        <section className="page-container cart-page">
            <div className="page-header">
                <div>
                    <span className="eyebrow">YOUR SELECTION</span>
                    <h1 className="page-title">Shopping cart</h1>
                    <p className="page-description">
                        Review your items and make sure everything is right
                        before checkout.
                    </p>
                </div>
                <Link className="text-link" to="/catalog">
                    Continue shopping <span aria-hidden="true">→</span>
                </Link>
            </div>

            <QueryState isLoading={cart.isLoading} error={cart.error}>
                {items.length === 0 ? (
                    <div className="empty-state cart-empty-state">
                        <span className="empty-state-icon" aria-hidden="true">
                            ⌑
                        </span>
                        <h2>Your cart is waiting for something great</h2>
                        <p>
                            You haven't added any products yet. Explore the
                            collection and find your next favourite device.
                        </p>
                        <Link className="button-primary" to="/catalog">
                            Explore the catalog{" "}
                            <span aria-hidden="true">↗</span>
                        </Link>
                    </div>
                ) : (
                    <div className="cart-layout">
                        <div className="cart-items-column">
                            <div className="cart-list-heading">
                                <span>PRODUCT</span>
                                <span>
                                    {items.length}{" "}
                                    {items.length === 1 ? "ITEM" : "ITEMS"}
                                </span>
                            </div>
                            <div className="cart-items-list">
                                {items.map((item) => (
                                    <article
                                        className="cart-item-card"
                                        key={item.id}
                                    >
                                        <Link
                                            className="cart-item-image"
                                            to={`/products/${item.slug}`}
                                            aria-label={`View ${item.productName}`}
                                        >
                                            {item.imageUrl ? (
                                                <img
                                                    src={item.imageUrl}
                                                    alt={item.productName}
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <span aria-hidden="true">
                                                    ES
                                                </span>
                                            )}
                                        </Link>
                                        <div className="cart-item-main">
                                            <div className="cart-item-heading">
                                                <div>
                                                    <span className="cart-item-overline">
                                                        ELECTRO SHOP PICK
                                                    </span>
                                                    <h2>
                                                        <Link
                                                            to={`/products/${item.slug}`}
                                                        >
                                                            {item.productName}
                                                        </Link>
                                                    </h2>
                                                    <span className="cart-item-sku">
                                                        SKU: {item.sku}
                                                    </span>
                                                </div>
                                                <button
                                                    className="cart-remove-button"
                                                    type="button"
                                                    onClick={() =>
                                                        remove.mutate(item.id)
                                                    }
                                                    aria-label={`Remove ${item.productName}`}
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                            <div className="cart-item-bottom">
                                                <div className="cart-quantity-block">
                                                    <span>QUANTITY</span>
                                                    <div className="quantity-control">
                                                        <button
                                                            className="quantity-button"
                                                            type="button"
                                                            aria-label="Decrease quantity"
                                                            disabled={
                                                                update.isPending
                                                            }
                                                            onClick={() =>
                                                                update.mutate({
                                                                    id: item.id,
                                                                    qty:
                                                                        item.qty -
                                                                        1,
                                                                })
                                                            }
                                                        >
                                                            −
                                                        </button>
                                                        <strong>
                                                            {item.qty}
                                                        </strong>
                                                        <button
                                                            className="quantity-button"
                                                            type="button"
                                                            aria-label="Increase quantity"
                                                            disabled={
                                                                update.isPending ||
                                                                item.qty >=
                                                                    item.stock
                                                            }
                                                            onClick={() =>
                                                                update.mutate({
                                                                    id: item.id,
                                                                    qty:
                                                                        item.qty +
                                                                        1,
                                                                })
                                                            }
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="cart-item-pricing">
                                                    <span>
                                                        UNIT PRICE{" "}
                                                        {formatPrice(
                                                            item.price,
                                                        )}
                                                    </span>
                                                    <strong>
                                                        {formatPrice(
                                                            item.price *
                                                                item.qty,
                                                        )}
                                                    </strong>
                                                </div>
                                            </div>
                                            {item.stock < item.qty && (
                                                <p
                                                    className="form-error cart-stock-warning"
                                                    role="alert"
                                                >
                                                    Only {item.stock} left in
                                                    stock.
                                                </p>
                                            )}
                                        </div>
                                    </article>
                                ))}
                            </div>
                            {(update.error || remove.error) && (
                                <p className="form-error" role="alert">
                                    {(update.error || remove.error)?.message}
                                </p>
                            )}
                        </div>

                        <aside className="summary-panel cart-summary-panel">
                            <span className="section-kicker">
                                ORDER OVERVIEW
                            </span>
                            <h2>Order summary</h2>
                            <div className="summary-line">
                                <span>Products ({items.length})</span>
                                <strong>{formatPrice(total)}</strong>
                            </div>
                            <div className="summary-line">
                                <span>Delivery</span>
                                <span className="summary-muted">
                                    Calculated at checkout
                                </span>
                            </div>
                            <div className="summary-divider" />
                            <div className="summary-line summary-grand-total">
                                <span>Subtotal</span>
                                <strong>{formatPrice(total)}</strong>
                            </div>
                            <p className="cart-summary-note">
                                Final delivery details and payment options will
                                be available in the next step.
                            </p>
                            <Link
                                className="button-primary cart-checkout-button"
                                to="/checkout"
                            >
                                Proceed to checkout{" "}
                                <span aria-hidden="true">→</span>
                            </Link>
                            <div className="cart-secure-note">
                                <span aria-hidden="true">⌑</span> Secure order
                                process
                            </div>
                        </aside>
                    </div>
                )}
            </QueryState>
        </section>
    );
}
