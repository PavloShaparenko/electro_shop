import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import type { CartResponse, ProductDetail } from "../types/api";
import { QueryState } from "../components/QueryState";
import { formatPrice } from "../utils";
import "./../styles/electro-shop.css";
export function ProductPage() {
    const { slug = "" } = useParams();
    const queryClient = useQueryClient();
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [message, setMessage] = useState("");
    const product = useQuery({
        queryKey: ["product", slug],
        queryFn: () =>
            api.get<{ item: ProductDetail }>(
                `/products/${encodeURIComponent(slug)}`,
            ),
    });
    const addToCart = useMutation({
        mutationFn: (variantId: number) =>
            api.post<CartResponse>("/cart/items", { variantId, qty: 1 }),
        onSuccess: async () => {
            setMessage("Item added to cart");
            await queryClient.invalidateQueries({ queryKey: ["cart"] });
        },
        onError: (error: Error) => setMessage(error.message),
    });

    const item = product.data?.item;
    const selectedVariant =
        item?.variants.find((variant) => variant.id === selectedId) ??
        item?.variants.find((variant) => variant.isDefault) ??
        item?.variants[0];
    const imageUrl = selectedVariant?.imageUrl ?? item?.images[0]?.url;
    const image = item?.images.find(
        (productImage) => productImage.url === imageUrl,
    );

    return (
        <section className="page-container product-page">
            <QueryState isLoading={product.isLoading} error={product.error}>
                {item && (
                    <>
                        <div className="product-detail-topline">
                            <span className="eyebrow">
                                ELECTRO SHOP / PRODUCT DETAILS
                            </span>
                            <span className="product-detail-assurance">
                                <i /> AUTHENTIC TECH. SMART CHOICES.
                            </span>
                        </div>
                        <div className="product-detail-layout">
                            <div className="product-detail-gallery">
                                <div className="product-detail-image-stage">
                                    <span
                                        className="product-image-glow"
                                        aria-hidden="true"
                                    />
                                    {imageUrl ? (
                                        <img
                                            src={imageUrl}
                                            alt={image?.alt || item.name}
                                        />
                                    ) : (
                                        <div
                                            className="product-detail-placeholder"
                                            aria-hidden="true"
                                        >
                                            <span>ES</span>
                                        </div>
                                    )}
                                    <span className="product-image-caption">
                                        DESIGNED FOR YOUR EVERYDAY
                                    </span>
                                </div>
                                <div className="product-gallery-note">
                                    <span
                                        className="gallery-note-icon"
                                        aria-hidden="true"
                                    >
                                        ✧
                                    </span>
                                    <span>
                                        Carefully selected technology, ready for
                                        your next chapter.
                                    </span>
                                </div>
                            </div>

                            <div className="product-detail-content">
                                <div className="product-detail-meta">
                                    {item.brand && (
                                        <span>{item.brand.name}</span>
                                    )}
                                    <span>{item.categorySlug}</span>
                                </div>
                                <h1 className="product-detail-title">
                                    {item.name}
                                </h1>
                                {item.description && (
                                    <p className="product-detail-description">
                                        {item.description}
                                    </p>
                                )}

                                {selectedVariant && (
                                    <div className="product-purchase-panel">
                                        <div className="product-purchase-top">
                                            <div>
                                                <span className="product-price-caption">
                                                    CURRENT PRICE
                                                </span>
                                                <strong className="product-detail-price">
                                                    {formatPrice(
                                                        selectedVariant.price,
                                                    )}
                                                </strong>
                                            </div>
                                            <span
                                                className={`product-stock-state ${selectedVariant.stock > 0 ? "is-available" : "is-unavailable"}`}
                                            >
                                                <i />{" "}
                                                {selectedVariant.stock > 0
                                                    ? `${selectedVariant.stock} in stock`
                                                    : "Out of stock"}
                                            </span>
                                        </div>
                                        <label className="form-field product-variant-field">
                                            <span>Choose your variant</span>
                                            <select
                                                value={selectedVariant.id}
                                                onChange={(event) =>
                                                    setSelectedId(
                                                        Number(
                                                            event.target.value,
                                                        ),
                                                    )
                                                }
                                            >
                                                {item.variants.map(
                                                    (variant) => (
                                                        <option
                                                            key={variant.id}
                                                            value={variant.id}
                                                        >
                                                            {variant.sku} —{" "}
                                                            {formatPrice(
                                                                variant.price,
                                                            )}{" "}
                                                            —{" "}
                                                            {variant.stock > 0
                                                                ? `${variant.stock} in stock`
                                                                : "out of stock"}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        </label>
                                        <div className="product-sku-line">
                                            <span>SKU</span>
                                            <strong>
                                                {selectedVariant.sku}
                                            </strong>
                                        </div>
                                        <button
                                            className="button-primary product-add-button"
                                            type="button"
                                            disabled={
                                                selectedVariant.stock <= 0 ||
                                                addToCart.isPending
                                            }
                                            onClick={() =>
                                                addToCart.mutate(
                                                    selectedVariant.id,
                                                )
                                            }
                                        >
                                            {addToCart.isPending
                                                ? "Adding to cart..."
                                                : "Add to cart"}
                                            <span aria-hidden="true">→</span>
                                        </button>
                                        {message && (
                                            <p
                                                className={
                                                    addToCart.isError
                                                        ? "form-error product-feedback"
                                                        : "product-feedback product-feedback-success"
                                                }
                                                role="status"
                                            >
                                                {message}
                                            </p>
                                        )}
                                        <div className="product-benefits">
                                            <span>
                                                <i aria-hidden="true">✓</i>{" "}
                                                Secure checkout
                                            </span>
                                            <span>
                                                <i aria-hidden="true">✓</i>{" "}
                                                Trusted electronics
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <section className="product-specifications">
                                    <div className="panel-heading">
                                        <div>
                                            <span className="section-kicker">
                                                PRODUCT INFORMATION
                                            </span>
                                            <h2>Specifications</h2>
                                        </div>
                                    </div>
                                    {item.attributes.length ? (
                                        <dl className="specification-list">
                                            {item.attributes.map(
                                                (attribute) => (
                                                    <div
                                                        className="specification-row"
                                                        key={attribute.slug}
                                                    >
                                                        <dt>
                                                            {attribute.name}
                                                        </dt>
                                                        <dd>
                                                            {attribute.value}
                                                        </dd>
                                                    </div>
                                                ),
                                            )}
                                        </dl>
                                    ) : (
                                        <p className="specifications-empty">
                                            Detailed specifications are not
                                            available for this product.
                                        </p>
                                    )}
                                    {selectedVariant &&
                                        selectedVariant.attributes.length >
                                            0 && (
                                            <div className="variant-specifications">
                                                <span className="section-kicker">
                                                    SELECTED VARIANT
                                                </span>
                                                <dl className="specification-list">
                                                    {selectedVariant.attributes.map(
                                                        (attribute) => (
                                                            <div
                                                                className="specification-row"
                                                                key={
                                                                    attribute.slug
                                                                }
                                                            >
                                                                <dt>
                                                                    {
                                                                        attribute.name
                                                                    }
                                                                </dt>
                                                                <dd>
                                                                    {
                                                                        attribute.value
                                                                    }
                                                                </dd>
                                                            </div>
                                                        ),
                                                    )}
                                                </dl>
                                            </div>
                                        )}
                                </section>
                            </div>
                        </div>
                    </>
                )}
            </QueryState>
        </section>
    );
}
