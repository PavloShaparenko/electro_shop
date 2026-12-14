import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Brand, Category, ProductListResponse } from "../types/api";
import { QueryState } from "../components/QueryState";
import { ProductCard } from "../components/ProductCard";
import "./../styles/electro-shop.css";
export function CatalogPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const queryString = useMemo(() => {
        const params = new URLSearchParams(searchParams);
        if (!params.has("page")) params.set("page", "1");
        if (!params.has("pageSize")) params.set("pageSize", "20");
        if (!params.has("sort")) params.set("sort", "new");
        return params.toString();
    }, [searchParams]);
    const [category, setCategory] = useState(
        searchParams.get("category") ?? "",
    );
    const [brand, setBrand] = useState(searchParams.get("brand") ?? "");
    const [minPrice, setMinPrice] = useState(
        searchParams.get("minPrice") ?? "",
    );
    const [maxPrice, setMaxPrice] = useState(
        searchParams.get("maxPrice") ?? "",
    );
    const [inStock, setInStock] = useState(searchParams.get("inStock") ?? "");
    const [sort, setSort] = useState(searchParams.get("sort") ?? "new");

    useEffect(() => {
        setCategory(searchParams.get("category") ?? "");
        setBrand(searchParams.get("brand") ?? "");
        setMinPrice(searchParams.get("minPrice") ?? "");
        setMaxPrice(searchParams.get("maxPrice") ?? "");
        setInStock(searchParams.get("inStock") ?? "");
        setSort(searchParams.get("sort") ?? "new");
    }, [searchParams]);

    const products = useQuery({
        queryKey: ["products", queryString],
        queryFn: () => api.get<ProductListResponse>(`/products?${queryString}`),
    });
    const categories = useQuery({
        queryKey: ["categories"],
        queryFn: () => api.get<{ items: Category[] }>("/categories"),
    });
    const brands = useQuery({
        queryKey: ["brands"],
        queryFn: () => api.get<{ items: Brand[] }>("/brands"),
    });

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const next = new URLSearchParams();
        if (category) next.set("category", category);
        if (brand) next.set("brand", brand);
        if (minPrice) next.set("minPrice", minPrice);
        if (maxPrice) next.set("maxPrice", maxPrice);
        if (inStock) next.set("inStock", inStock);
        next.set("sort", sort);
        next.set("page", "1");
        next.set("pageSize", "20");
        setSearchParams(next);
    }

    function changePage(page: number) {
        const next = new URLSearchParams(searchParams);
        next.set("page", String(page));
        setSearchParams(next);
    }

    const currentPage = Number(searchParams.get("page") || 1);
    const pageSize = products.data?.pageSize ?? 20;
    const totalPages = Math.max(
        1,
        Math.ceil((products.data?.total ?? 0) / pageSize),
    );

    return (
        <section className="page-container catalog-page">
            <div className="page-header catalog-page-header">
                <div>
                    <span className="eyebrow">FIND YOUR NEXT UPGRADE</span>
                    <h1 className="page-title">Explore the catalog</h1>
                    <p className="page-description">
                        Discover carefully selected electronics, accessories and
                        everyday essentials.
                    </p>
                </div>
                <div className="catalog-header-mark" aria-hidden="true">
                    <span>ES</span>
                    <i />
                </div>
            </div>

            <form
                className="filter-panel catalog-filter-panel"
                onSubmit={applyFilters}
            >
                <div className="filter-panel-heading">
                    <div>
                        <span className="section-kicker">
                            REFINE YOUR SEARCH
                        </span>
                        <h2>Filters</h2>
                    </div>
                    <span className="filter-panel-caption">
                        Find the right fit for you
                    </span>
                </div>
                <div className="catalog-filter-grid">
                    <label className="form-field">
                        <span>Category</span>
                        <select
                            value={category}
                            onChange={(event) =>
                                setCategory(event.target.value)
                            }
                        >
                            <option value="">All categories</option>
                            {categories.data?.items.map((item) => (
                                <option key={item.id} value={item.slug}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="form-field">
                        <span>Brand</span>
                        <select
                            value={brand}
                            onChange={(event) => setBrand(event.target.value)}
                        >
                            <option value="">All brands</option>
                            {brands.data?.items.map((item) => (
                                <option key={item.id} value={item.slug}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="form-field">
                        <span>
                            Minimum price <small>PLN</small>
                        </span>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={minPrice}
                            onChange={(event) =>
                                setMinPrice(event.target.value)
                            }
                            placeholder="0.00"
                        />
                    </label>
                    <label className="form-field">
                        <span>
                            Maximum price <small>PLN</small>
                        </span>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={maxPrice}
                            onChange={(event) =>
                                setMaxPrice(event.target.value)
                            }
                            placeholder="Any price"
                        />
                    </label>
                    <label className="form-field">
                        <span>Availability</span>
                        <select
                            value={inStock}
                            onChange={(event) => setInStock(event.target.value)}
                        >
                            <option value="">Any availability</option>
                            <option value="1">In stock</option>
                            <option value="0">Out of stock</option>
                        </select>
                    </label>
                    <label className="form-field">
                        <span>Sort by</span>
                        <select
                            value={sort}
                            onChange={(event) => setSort(event.target.value)}
                        >
                            <option value="new">Newest first</option>
                            <option value="price_asc">
                                Price: Low to high
                            </option>
                            <option value="price_desc">
                                Price: High to low
                            </option>
                        </select>
                    </label>
                </div>
                <div className="catalog-filter-actions">
                    <span>Prices shown in Polish złoty (PLN)</span>
                    <button className="button-primary" type="submit">
                        Apply filters <span aria-hidden="true">↗</span>
                    </button>
                </div>
            </form>

            <QueryState isLoading={products.isLoading} error={products.error}>
                <div className="catalog-results-heading">
                    <div>
                        <span className="section-kicker">THE COLLECTION</span>
                        <h2>Available products</h2>
                    </div>
                    <span className="catalog-result-count">
                        <strong>{products.data?.total ?? 0}</strong> products
                        found
                    </span>
                </div>
                {products.data?.items.length ? (
                    <section className="product-grid catalog-product-grid">
                        {products.data.items.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </section>
                ) : (
                    <div className="empty-state catalog-empty-state">
                        <span className="empty-state-icon" aria-hidden="true">
                            ⌕
                        </span>
                        <h2>No products found</h2>
                        <p>Try changing your filters to see more products.</p>
                    </div>
                )}
                <div className="catalog-pagination">
                    <button
                        className="button-secondary"
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => changePage(currentPage - 1)}
                    >
                        <span aria-hidden="true">←</span> Previous
                    </button>
                    <span>
                        Page <strong>{currentPage}</strong> of{" "}
                        <strong>{totalPages}</strong>
                    </span>
                    <button
                        className="button-secondary"
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() => changePage(currentPage + 1)}
                    >
                        Next <span aria-hidden="true">→</span>
                    </button>
                </div>
            </QueryState>
        </section>
    );
}
