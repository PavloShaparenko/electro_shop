import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { CartResponse } from "../types/api";
import { formatPrice } from "../utils";
import "./../styles/electro-shop.css";
interface CreatedOrder {
    id: number;
    number: string;
    status: string;
    grandTotal: number;
}

export function CheckoutPage() {
    const { user, isLoading: authLoading } = useAuth();
    const [deliveryMethod, setDeliveryMethod] = useState<
        "pickup" | "courier" | "nova_poshta"
    >("courier");
    const cart = useQuery({
        queryKey: ["cart"],
        queryFn: () => api.get<CartResponse>("/cart"),
        enabled: !authLoading,
    });
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const checkout = useMutation({
        mutationFn: (body: unknown) => api.post<CreatedOrder>("/orders", body),
        onSuccess: async (order) => {
            await queryClient.invalidateQueries({ queryKey: ["cart"] });
            navigate(
                `/order-success?number=${encodeURIComponent(order.number)}&id=${order.id}`,
            );
        },
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        checkout.mutate({
            contacts: {
                name: String(form.get("name")),
                email: String(form.get("email")),
                phone: String(form.get("phone")),
            },
            deliveryMethod,
            payload:
                deliveryMethod === "courier"
                    ? {
                          city: String(form.get("city") || ""),
                          street: String(form.get("street") || ""),
                          building: String(form.get("building") || ""),
                          apartment: String(form.get("apartment") || ""),
                      }
                    : deliveryMethod === "nova_poshta"
                      ? {
                            city: String(form.get("city") || ""),
                            novaPoshta: String(form.get("novaPoshta") || ""),
                        }
                      : {},
            paymentMethod: "cod",
            comment: String(form.get("comment") || ""),
        });
    }

    if (authLoading)
        return (
            <div className="query-state query-state-loading">
                <span className="loading-spinner" />
                Checking your session...
            </div>
        );
    if (cart.isLoading)
        return (
            <div className="query-state query-state-loading">
                <span className="loading-spinner" />
                Loading your cart...
            </div>
        );
    if (cart.error)
        return (
            <p className="form-error checkout-standalone-error" role="alert">
                {cart.error.message}
            </p>
        );
    if (!cart.data?.items.length) {
        return (
            <section className="page-container checkout-page">
                <div className="empty-state checkout-empty-state">
                    <span className="empty-state-icon" aria-hidden="true">
                        ⌑
                    </span>
                    <h2>Your cart is empty</h2>
                    <p>Add a few products before moving to checkout.</p>
                    <Link className="button-primary" to="/catalog">
                        Explore the catalog <span aria-hidden="true">↗</span>
                    </Link>
                </div>
            </section>
        );
    }

    const total = cart.data.items.reduce(
        (sum, item) => sum + item.price * item.qty,
        0,
    );

    return (
        <section className="page-container checkout-page">
            <div className="page-header">
                <div>
                    <span className="eyebrow">ALMOST YOURS</span>
                    <h1 className="page-title">Checkout</h1>
                    <p className="page-description">
                        Add your contact and delivery details to complete your
                        order.
                    </p>
                </div>
                <div className="checkout-steps" aria-label="Checkout progress">
                    <span className="checkout-step is-complete">
                        <i>✓</i> Cart
                    </span>
                    <span className="checkout-step is-current">
                        <i>2</i> Details
                    </span>
                    <span className="checkout-step">
                        <i>3</i> Done
                    </span>
                </div>
            </div>

            <div className="checkout-layout">
                <form
                    className="checkout-panel checkout-form-panel"
                    onSubmit={submit}
                >
                    <section className="checkout-form-section">
                        <div className="panel-heading">
                            <div>
                                <span className="section-kicker">
                                    01 / YOUR DETAILS
                                </span>
                                <h2>Contact information</h2>
                                <p>
                                    We'll use these details to confirm your
                                    order.
                                </p>
                            </div>
                            <span
                                className="checkout-section-icon"
                                aria-hidden="true"
                            >
                                ✳
                            </span>
                        </div>
                        <div className="form-grid">
                            <label className="form-field">
                                <span>Full name</span>
                                <input
                                    name="name"
                                    required
                                    maxLength={100}
                                    defaultValue={user?.name ?? ""}
                                    autoComplete="name"
                                    placeholder="Your full name"
                                />
                            </label>
                            <label className="form-field">
                                <span>Email address</span>
                                <input
                                    name="email"
                                    type="email"
                                    required
                                    maxLength={254}
                                    defaultValue={user?.email ?? ""}
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                />
                            </label>
                            <label className="form-field form-field-full">
                                <span>Phone number</span>
                                <input
                                    name="phone"
                                    type="tel"
                                    required
                                    maxLength={32}
                                    autoComplete="tel"
                                    placeholder="+48 000 000 000"
                                />
                            </label>
                        </div>
                    </section>

                    <div className="checkout-divider" />

                    <section className="checkout-form-section">
                        <div className="panel-heading">
                            <div>
                                <span className="section-kicker">
                                    02 / DELIVERY
                                </span>
                                <h2>Where should we send it?</h2>
                                <p>
                                    Choose the most convenient delivery method.
                                </p>
                            </div>
                            <span
                                className="checkout-section-icon"
                                aria-hidden="true"
                            >
                                ⌖
                            </span>
                        </div>
                        <label className="form-field">
                            <span>Delivery method</span>
                            <select
                                name="deliveryMethod"
                                value={deliveryMethod}
                                onChange={(event) => {
                                    const value = event.target.value;
                                    if (
                                        value === "pickup" ||
                                        value === "courier" ||
                                        value === "nova_poshta"
                                    ) {
                                        setDeliveryMethod(value);
                                    }
                                }}
                            >
                                <option value="pickup">Pickup</option>
                                <option value="courier">
                                    Courier delivery
                                </option>
                                <option value="nova_poshta">Nova Poshta</option>
                            </select>
                        </label>

                        {deliveryMethod === "courier" && (
                            <div className="form-grid checkout-address-fields">
                                <label className="form-field form-field-full">
                                    <span>City</span>
                                    <input
                                        name="city"
                                        required
                                        placeholder="City"
                                        autoComplete="address-level2"
                                    />
                                </label>
                                <label className="form-field form-field-full">
                                    <span>Street</span>
                                    <input
                                        name="street"
                                        required
                                        placeholder="Street name"
                                        autoComplete="street-address"
                                    />
                                </label>
                                <label className="form-field">
                                    <span>Building</span>
                                    <input
                                        name="building"
                                        placeholder="Building number"
                                    />
                                </label>
                                <label className="form-field">
                                    <span>Apartment</span>
                                    <input
                                        name="apartment"
                                        placeholder="Apartment (optional)"
                                    />
                                </label>
                            </div>
                        )}

                        {deliveryMethod === "nova_poshta" && (
                            <div className="form-grid checkout-address-fields">
                                <label className="form-field form-field-full">
                                    <span>City</span>
                                    <input
                                        name="city"
                                        required
                                        placeholder="City"
                                    />
                                </label>
                                <label className="form-field form-field-full">
                                    <span>Nova Poshta branch</span>
                                    <input
                                        name="novaPoshta"
                                        required
                                        placeholder="Branch number or address"
                                    />
                                </label>
                            </div>
                        )}
                        {deliveryMethod === "pickup" && (
                            <div className="checkout-pickup-note">
                                <span aria-hidden="true">ⓘ</span> You have
                                selected pickup. No delivery address is
                                required.
                            </div>
                        )}
                    </section>

                    <div className="checkout-divider" />

                    <section className="checkout-form-section">
                        <div className="panel-heading">
                            <div>
                                <span className="section-kicker">
                                    03 / PAYMENT
                                </span>
                                <h2>Payment method</h2>
                                <p>Pay when your order arrives.</p>
                            </div>
                            <span
                                className="checkout-section-icon"
                                aria-hidden="true"
                            >
                                ◇
                            </span>
                        </div>
                        <div className="payment-method-card">
                            <span
                                className="payment-method-icon"
                                aria-hidden="true"
                            >
                                ₣
                            </span>
                            <div>
                                <strong>Cash on delivery</strong>
                                <span>Cash on Delivery (COD)</span>
                            </div>
                            <span className="payment-selected">Selected</span>
                        </div>
                        <label className="form-field checkout-comment-field">
                            <span>
                                Order note <small>Optional</small>
                            </span>
                            <textarea
                                name="comment"
                                maxLength={1000}
                                placeholder="Anything we should know about your order?"
                            />
                        </label>
                    </section>

                    {checkout.error && (
                        <p className="form-error" role="alert">
                            {checkout.error.message}
                        </p>
                    )}
                    <button
                        className="button-primary checkout-submit"
                        type="submit"
                        disabled={checkout.isPending}
                    >
                        {checkout.isPending
                            ? "Submitting your order..."
                            : "Confirm order"}
                        <span aria-hidden="true">→</span>
                    </button>
                    <p className="checkout-legal-note">
                        <span aria-hidden="true">⌑</span> By confirming, your
                        order details will be sent securely.
                    </p>
                </form>

                <aside className="summary-panel checkout-summary-panel">
                    <span className="section-kicker">YOUR SELECTION</span>
                    <h2>Order summary</h2>
                    <div className="checkout-summary-items">
                        {cart.data.items.map((item) => (
                            <div
                                className="checkout-summary-item"
                                key={item.id}
                            >
                                <div className="checkout-summary-image">
                                    {item.imageUrl ? (
                                        <img
                                            src={item.imageUrl}
                                            alt={item.productName}
                                        />
                                    ) : (
                                        <span>ES</span>
                                    )}
                                </div>
                                <div className="checkout-summary-info">
                                    <strong>{item.productName}</strong>
                                    <span>Qty {item.qty}</span>
                                </div>
                                <strong className="checkout-summary-price">
                                    {formatPrice(item.price * item.qty)}
                                </strong>
                            </div>
                        ))}
                    </div>
                    <div className="summary-divider" />
                    <div className="summary-line">
                        <span>Products</span>
                        <strong>{formatPrice(total)}</strong>
                    </div>
                    <div className="summary-line">
                        <span>Delivery</span>
                        <span className="summary-muted">To be arranged</span>
                    </div>
                    <div className="summary-divider" />
                    <div className="summary-line summary-grand-total">
                        <span>Total</span>
                        <strong>{formatPrice(total)}</strong>
                    </div>
                    <p className="checkout-summary-footnote">
                        The final delivery cost, if applicable, will be
                        confirmed with your order.
                    </p>
                </aside>
            </div>
        </section>
    );
}
