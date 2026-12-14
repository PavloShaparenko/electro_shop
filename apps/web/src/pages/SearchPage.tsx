import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { ProductListResponse } from "../types/api";
import { QueryState } from "../components/QueryState";
import { ProductCard } from "../components/ProductCard";
import "./../styles/electro-shop.css";
export function SearchPage() {
    const [params] = useSearchParams();
    const q = params.get("q")?.trim() ?? "";
    const query = new URLSearchParams({
        q,
        page: "1",
        pageSize: "20",
        sort: "new",
    }).toString();
    const result = useQuery({
        queryKey: ["search", query],
        enabled: q.length > 0,
        queryFn: () => api.get<ProductListResponse>(`/search?${query}`),
    });

    return (
        <section className="search-page">
            <header className="search-page-hero">
                <div className="search-page-hero-copy">
                    <span className="eyebrow">PRODUCT DISCOVERY</span>
                    <h1 className="search-page-title">
                        Find your next <span>favorite device.</span>
                    </h1>
                    <p className="search-page-description">
                        Explore our collection of electronics and discover the
                        tech that fits your everyday life.
                    </p>
                    {q && (
                        <div className="search-query-chip">
                            <span className="search-query-indicator" />
                            <span>Searching for</span>
                            <strong>{q}</strong>
                        </div>
                    )}
                </div>

                <div className="search-page-visual" aria-hidden="true">
                    <span className="search-visual-orbit search-orbit-outer" />
                    <span className="search-visual-orbit search-orbit-middle" />
                    <span className="search-visual-orbit search-orbit-inner" />
                    <span className="search-visual-glass">
                        <span className="search-visual-handle" />
                    </span>
                    <i className="search-visual-spark search-spark-one" />
                    <i className="search-visual-spark search-spark-two" />
                    <i className="search-visual-spark search-spark-three" />
                </div>
            </header>

            {!q && (
                <div className="search-empty search-empty-prompt">
                    <div className="search-empty-icon" aria-hidden="true">
                        <span>⌕</span>
                    </div>
                    <span className="section-kicker">READY WHEN YOU ARE</span>
                    <h2>What are you looking for?</h2>
                    <p>
                        Enter a product name, brand, or category in the search
                        bar above to explore the Electro Shop collection.
                    </p>
                </div>
            )}

            {q && (
                <section
                    className="search-results-section"
                    aria-label={`Search results for ${q}`}
                >
                    <div className="search-results-heading">
                        <div>
                            <span className="section-kicker">
                                MATCHING PRODUCTS
                            </span>
                            <h2>
                                Results for <span>“{q}”</span>
                            </h2>
                        </div>
                        <div className="search-result-count">
                            <strong>{result.data?.total ?? "—"}</strong>
                            <span>products found</span>
                        </div>
                    </div>

                    <QueryState
                        isLoading={result.isLoading}
                        error={result.error}
                    >
                        {result.data?.items.length ? (
                            <div className="product-grid search-product-grid">
                                {result.data.items.map((item) => (
                                    <ProductCard key={item.id} product={item} />
                                ))}
                            </div>
                        ) : (
                            <div className="search-empty search-empty-results">
                                <div
                                    className="search-empty-icon"
                                    aria-hidden="true"
                                >
                                    <span>⌕</span>
                                </div>
                                <h3>No products found</h3>
                                <p>
                                    We couldn’t find anything matching “{q}”.
                                    Try a different product name, brand, or
                                    category.
                                </p>
                            </div>
                        )}
                    </QueryState>
                </section>
            )}
        </section>
    );
}
