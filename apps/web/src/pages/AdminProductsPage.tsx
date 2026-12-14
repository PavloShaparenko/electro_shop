import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Brand, Category } from "../types/api";
import "./../styles/electro-shop.css";
interface AdminProduct {
    id: number;
    name: string;
    slug: string;
    status: string;
}

interface AdminVariant {
    id: number;
    sku: string;
    isDefault: boolean;
}

export function AdminProductsPage() {
    const [createdProduct, setCreatedProduct] = useState<AdminProduct | null>(
        null,
    );
    const [variantCreated, setVariantCreated] = useState<AdminVariant | null>(
        null,
    );
    const [imageAdded, setImageAdded] = useState(false);
    const [notice, setNotice] = useState("");
    const categories = useQuery({
        queryKey: ["categories"],
        queryFn: () => api.get<{ items: Category[] }>("/categories"),
    });
    const brands = useQuery({
        queryKey: ["brands"],
        queryFn: () => api.get<{ items: Brand[] }>("/brands"),
    });

    const createProduct = useMutation({
        mutationFn: (body: unknown) =>
            api.post<{ item: AdminProduct }>("/admin/products", body),
        onSuccess: ({ item }) => {
            setCreatedProduct(item);
            setNotice(
                `Product draft created. ID: ${item.id}. Now add a variant.`,
            );
        },
        onError: (error: Error) => setNotice(error.message),
    });
    const createVariant = useMutation({
        mutationFn: ({
            productId,
            body,
        }: {
            productId: number;
            body: unknown;
        }) =>
            api.post<{ item: AdminVariant }>(
                `/admin/products/${productId}/variants`,
                body,
            ),
        onSuccess: ({ item }) => {
            setVariantCreated(item);
            setNotice(
                `Variant ${item.sku} created. You can now activate the product.`,
            );
        },
        onError: (error: Error) => setNotice(error.message),
    });
    const addImage = useMutation({
        mutationFn: ({
            productId,
            url,
            alt,
        }: {
            productId: number;
            url: string;
            alt: string;
        }) =>
            api.post<{ item: { id: number } }>(
                `/admin/products/${productId}/images`,
                { url, alt },
            ),
        onSuccess: () => {
            setImageAdded(true);
            setNotice("Image added.");
        },
        onError: (error: Error) => setNotice(error.message),
    });
    const activate = useMutation({
        mutationFn: (productId: number) =>
            api.patch<{ item: AdminProduct }>(`/admin/products/${productId}`, {
                status: "active",
            }),
        onSuccess: ({ item }) => {
            setCreatedProduct(item);
            setNotice("Product activated and is now visible in the catalog.");
        },
        onError: (error: Error) => setNotice(error.message),
    });

    function submitProduct(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        createProduct.mutate({
            name: String(form.get("name")),
            slug: String(form.get("slug")),
            categoryId: Number(form.get("categoryId")),
            brandId: form.get("brandId") ? Number(form.get("brandId")) : null,
            description: String(form.get("description") || ""),
        });
    }

    function submitVariant(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!createdProduct) return;
        const form = new FormData(event.currentTarget);
        const oldPriceRaw = String(form.get("oldPrice") || "");
        createVariant.mutate({
            productId: createdProduct.id,
            body: {
                sku: String(form.get("sku")),
                price: Number(form.get("price")),
                oldPrice: oldPriceRaw ? Number(oldPriceRaw) : null,
                stock: Number(form.get("stock")),
                isDefault: true,
            },
        });
    }

    function submitImage(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!createdProduct) return;
        const form = new FormData(event.currentTarget);
        addImage.mutate({
            productId: createdProduct.id,
            url: String(form.get("url")),
            alt: String(form.get("alt") || createdProduct.name),
        });
    }

    function reset() {
        setCreatedProduct(null);
        setVariantCreated(null);
        setImageAdded(false);
        setNotice("");
    }

    return (
        <section className="page-container admin-page admin-products-page">
            <div className="page-header">
                <div>
                    <span className="eyebrow">STORE MANAGEMENT</span>
                    <h1 className="page-title">Create a product</h1>
                    <p className="page-description">
                        Add product details, configure its first variant and
                        publish it to the catalog.
                    </p>
                </div>
                <div className="admin-page-mark" aria-hidden="true">
                    ES / ADMIN
                </div>
            </div>

            <div
                className="product-creation-steps"
                aria-label="Product creation steps"
            >
                <div
                    className={`creation-step ${!createdProduct ? "is-current" : "is-complete"}`}
                >
                    <span>01</span>
                    <strong>Product</strong>
                </div>
                <div
                    className={`creation-step ${createdProduct ? (variantCreated ? "is-complete" : "is-current") : ""}`}
                >
                    <span>02</span>
                    <strong>Variant</strong>
                </div>
                <div
                    className={`creation-step ${variantCreated ? (imageAdded ? "is-complete" : "is-current") : ""}`}
                >
                    <span>03</span>
                    <strong>Image</strong>
                </div>
                <div
                    className={`creation-step ${createdProduct?.status === "active" ? "is-complete" : ""}`}
                >
                    <span>04</span>
                    <strong>Publish</strong>
                </div>
            </div>

            {!createdProduct && (
                <section className="admin-flow-card">
                    <div className="admin-flow-heading">
                        <span className="step-number">01</span>
                        <div>
                            <span className="section-kicker">
                                PRODUCT SETUP
                            </span>
                            <h2>Basic information</h2>
                            <p>
                                Start with the product name and where it belongs
                                in the store.
                            </p>
                        </div>
                    </div>
                    <form className="admin-form-grid" onSubmit={submitProduct}>
                        <label>
                            Product name
                            <input
                                name="name"
                                required
                                maxLength={250}
                                placeholder="e.g. Apple iPhone 15"
                            />
                        </label>
                        <label>
                            Product slug
                            <input
                                name="slug"
                                required
                                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                                placeholder="apple-iphone-15"
                            />
                            <span className="field-hint">
                                Use lowercase letters, numbers and hyphens.
                            </span>
                        </label>
                        <label>
                            Category
                            <select name="categoryId" required defaultValue="">
                                <option value="" disabled>
                                    Select category
                                </option>
                                {categories.data?.items.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Brand
                            <select name="brandId" defaultValue="">
                                <option value="">No brand</option>
                                {brands.data?.items.map((brand) => (
                                    <option key={brand.id} value={brand.id}>
                                        {brand.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="admin-field-full">
                            Description
                            <textarea
                                name="description"
                                maxLength={20000}
                                placeholder="Describe the product's key features..."
                            />
                        </label>
                        <div className="admin-form-actions">
                            <button
                                className="button-primary"
                                type="submit"
                                disabled={createProduct.isPending}
                            >
                                {createProduct.isPending
                                    ? "Creating..."
                                    : "Create draft"}
                                <span aria-hidden="true">→</span>
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {createdProduct && (
                <div className="admin-product-workflow">
                    <div className="created-product-banner">
                        <div
                            className="created-product-icon"
                            aria-hidden="true"
                        >
                            ✓
                        </div>
                        <div className="created-product-copy">
                            <span className="section-kicker">
                                PRODUCT DRAFT CREATED
                            </span>
                            <strong>{createdProduct.name}</strong>
                            <span>
                                ID {createdProduct.id}{" "}
                                <span aria-hidden="true">·</span>{" "}
                                {createdProduct.status}
                            </span>
                        </div>
                        <span
                            className={`status-pill status-${createdProduct.status}`}
                        >
                            <span className="status-dot" aria-hidden="true" />
                            {createdProduct.status}
                        </span>
                    </div>

                    {!variantCreated && (
                        <section className="admin-flow-card">
                            <div className="admin-flow-heading">
                                <span className="step-number">02</span>
                                <div>
                                    <span className="section-kicker">
                                        PRODUCT CONFIGURATION
                                    </span>
                                    <h2>First variant</h2>
                                    <p>
                                        This will become the default purchasable
                                        variant.
                                    </p>
                                </div>
                            </div>
                            <form
                                className="admin-form-grid"
                                onSubmit={submitVariant}
                            >
                                <label>
                                    SKU
                                    <input
                                        name="sku"
                                        required
                                        maxLength={100}
                                        placeholder="e.g. IP15-128-BLK"
                                    />
                                </label>
                                <label>
                                    Price (PLN)
                                    <input
                                        name="price"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        required
                                        placeholder="0.00"
                                    />
                                </label>
                                <label>
                                    Old price (PLN)
                                    <input
                                        name="oldPrice"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        placeholder="Optional"
                                    />
                                </label>
                                <label>
                                    Stock quantity
                                    <input
                                        name="stock"
                                        type="number"
                                        min="0"
                                        step="1"
                                        defaultValue="0"
                                    />
                                </label>
                                <div className="admin-form-actions">
                                    <button
                                        className="button-primary"
                                        type="submit"
                                        disabled={createVariant.isPending}
                                    >
                                        {createVariant.isPending
                                            ? "Creating..."
                                            : "Add variant"}
                                        <span aria-hidden="true">→</span>
                                    </button>
                                </div>
                            </form>
                        </section>
                    )}

                    {variantCreated && (
                        <>
                            <div className="created-variant-banner">
                                <span
                                    className="variant-check"
                                    aria-hidden="true"
                                >
                                    ✓
                                </span>
                                <div>
                                    <strong>Variant added</strong>
                                    <span>
                                        SKU: {variantCreated.sku}{" "}
                                        <span aria-hidden="true">·</span> ID{" "}
                                        {variantCreated.id}
                                    </span>
                                </div>
                            </div>

                            {!imageAdded && (
                                <section className="admin-flow-card">
                                    <div className="admin-flow-heading">
                                        <span className="step-number">03</span>
                                        <div>
                                            <span className="section-kicker">
                                                PRODUCT MEDIA
                                            </span>
                                            <h2>Add a product image</h2>
                                            <p>
                                                An image is optional, but it
                                                helps customers recognise the
                                                product.
                                            </p>
                                        </div>
                                        <span className="optional-tag">
                                            OPTIONAL
                                        </span>
                                    </div>
                                    <form
                                        className="admin-form-grid"
                                        onSubmit={submitImage}
                                    >
                                        <label className="admin-field-full">
                                            Image URL
                                            <input
                                                name="url"
                                                type="url"
                                                required
                                                placeholder="https://example.com/product-image.jpg"
                                            />
                                        </label>
                                        <label className="admin-field-full">
                                            Alt text
                                            <input
                                                name="alt"
                                                placeholder={
                                                    createdProduct.name
                                                }
                                            />
                                        </label>
                                        <div className="admin-form-actions">
                                            <button
                                                className="button-primary"
                                                type="submit"
                                                disabled={addImage.isPending}
                                            >
                                                {addImage.isPending
                                                    ? "Adding..."
                                                    : "Add image"}
                                                <span aria-hidden="true">
                                                    →
                                                </span>
                                            </button>
                                        </div>
                                    </form>
                                </section>
                            )}

                            <section className="admin-flow-card publish-card">
                                <div className="admin-flow-heading">
                                    <span className="step-number">04</span>
                                    <div>
                                        <span className="section-kicker">
                                            FINAL STEP
                                        </span>
                                        <h2>Publish product</h2>
                                        <p>
                                            Activate the product to make it
                                            visible in the customer catalog.
                                        </p>
                                    </div>
                                </div>
                                {createdProduct.status !== "active" ? (
                                    <div className="publish-actions">
                                        <div className="publish-readiness">
                                            <span className="publish-readiness-dot" />
                                            <span>
                                                Product draft is ready for
                                                publication.
                                            </span>
                                        </div>
                                        <button
                                            className="button-primary"
                                            type="button"
                                            disabled={activate.isPending}
                                            onClick={() =>
                                                activate.mutate(
                                                    createdProduct.id,
                                                )
                                            }
                                        >
                                            {activate.isPending
                                                ? "Activating..."
                                                : "Activate product"}
                                            <span aria-hidden="true">↗</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="published-confirmation">
                                        <span aria-hidden="true">✓</span>
                                        <div>
                                            <strong>Product published</strong>
                                            <p>
                                                This product is now visible in
                                                the catalog.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </section>
                        </>
                    )}

                    <div className="admin-reset-row">
                        <button
                            className="button-ghost"
                            type="button"
                            onClick={reset}
                        >
                            + Create another product
                        </button>
                    </div>
                </div>
            )}

            {notice && (
                <p className="notice-banner" role="status">
                    <span className="notice-indicator" aria-hidden="true" />
                    {notice}
                </p>
            )}
            {(categories.error || brands.error) && (
                <p className="admin-error-banner" role="alert">
                    {categories.error?.message || brands.error?.message}
                </p>
            )}
        </section>
    );
}
