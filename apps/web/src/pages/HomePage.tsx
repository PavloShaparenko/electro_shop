import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Category, ProductListResponse } from "../types/api";
import { QueryState } from "../components/QueryState";
import { ProductCard } from "../components/ProductCard";
import "./../styles/electro-shop.css";
export function HomePage() {
    const categories = useQuery({
        queryKey: ["categories"],
        queryFn: () => api.get<{ items: Category[] }>("/categories"),
    });
    const products = useQuery({
        queryKey: ["home-products"],
        queryFn: () =>
            api.get<ProductListResponse>(
                "/products?page=1&pageSize=8&sort=new",
            ),
    });

    return (
        <div className="page-container home-page">
            <section className="hero-panel">
                <div className="hero-copy">
                    <span className="eyebrow">The next generation of tech</span>
                    <h1 className="hero-title">
                        Find your next <span>favorite</span> device.
                    </h1>
                    <p className="hero-description">
                        Discover carefully selected electronics, everyday
                        essentials and smart upgrades — all in one place.
                    </p>
                    <div className="hero-actions">
                        <Link to="/catalog" className="button-primary">
                            Explore catalog <span aria-hidden="true">→</span>
                        </Link>
                        <a href="#new-arrivals" className="button-secondary">
                            See what&apos;s new
                        </a>
                    </div>
                </div>

                <div className="hero-visual" aria-hidden="true">
                    <div className="hero-orb" />
                    <div className="hero-device" />
                    <div className="hero-floating-card card-top">
                        <span className="hero-floating-icon">✦</span>
                        <span>
                            <strong>New arrivals</strong>Fresh tech picks
                        </span>
                    </div>
                    <div className="hero-floating-card card-bottom">
                        <span className="hero-floating-icon">↗</span>
                        <span>
                            <strong>Smart choices</strong>For everyday life
                        </span>
                    </div>
                </div>
            </section>

            <section
                className="section-block"
                aria-labelledby="categories-title"
            >
                <div className="section-heading">
                    <div>
                        <span className="section-kicker">
                            Explore the store
                        </span>
                        <h2 id="categories-title">Shop by category</h2>
                        <p className="section-subtitle">
                            Find the tech that fits your world.
                        </p>
                    </div>
                    <Link to="/catalog" className="text-link">
                        All products <span aria-hidden="true">→</span>
                    </Link>
                </div>

                <QueryState
                    isLoading={categories.isLoading}
                    error={categories.error}
                >
                    <div className="category-grid">
                        {categories.data?.items.map((category, index) => (
                            <Link
                                key={category.id}
                                className="category-card"
                                to={`/catalog?category=${category.slug}`}
                            >
                                <span
                                    className="category-symbol"
                                    aria-hidden="true"
                                >
                                    {String(index + 1).padStart(2, "0")}
                                </span>
                                <span className="category-name">
                                    {category.name}
                                </span>
                                <span
                                    className="category-arrow"
                                    aria-hidden="true"
                                >
                                    ↗
                                </span>
                            </Link>
                        ))}
                    </div>
                </QueryState>
            </section>

            <section
                className="section-block"
                id="new-arrivals"
                aria-labelledby="new-arrivals-title"
            >
                <div className="section-heading">
                    <div>
                        <span className="section-kicker">Just landed</span>
                        <h2 id="new-arrivals-title">New arrivals</h2>
                        <p className="section-subtitle">
                            The latest additions to the Electro Shop collection.
                        </p>
                    </div>
                    <Link to="/catalog?sort=new" className="text-link">
                        View catalog <span aria-hidden="true">→</span>
                    </Link>
                </div>

                <QueryState
                    isLoading={products.isLoading}
                    error={products.error}
                >
                    <section className="product-grid" aria-label="New products">
                        {products.data?.items.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </section>
                </QueryState>
            </section>
        </div>
    );
}
