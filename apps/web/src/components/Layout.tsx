import { useState, type FormEvent } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { CartResponse } from "../types/api";
import "./../styles/electro-shop.css";

export function Layout() {
    const { user, logout, isLoading } = useAuth();
    const [query, setQuery] = useState("");
    const navigate = useNavigate();
    const { data: cart } = useQuery({
        queryKey: ["cart"],
        queryFn: () => api.get<CartResponse>("/cart"),
        staleTime: 30_000,
        enabled: !isLoading,
    });

    function submitSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const value = query.trim();
        if (value) navigate(`/search?q=${encodeURIComponent(value)}`);
    }

    async function handleLogout() {
        await logout();
        navigate("/");
    }

    const cartCount = cart?.items.reduce((sum, item) => sum + item.qty, 0) ?? 0;

    return (
        <div className="app-shell">
            <header className="site-header">
                <div className="header-inner">
                    <Link
                        to="/"
                        className="brand"
                        aria-label="Electro Shop home"
                    >
                        <span className="brand-mark" aria-hidden="true">
                            E
                        </span>
                        <span className="brand-name">
                            Electro <span>Shop</span>
                        </span>
                    </Link>

                    <nav className="main-nav" aria-label="Main navigation">
                        <Link to="/catalog">Catalog</Link>
                        <Link to="/cart" className="cart-link">
                            Cart <span className="cart-badge">{cartCount}</span>
                        </Link>
                    </nav>

                    <form className="header-search" onSubmit={submitSearch}>
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search products..."
                            aria-label="Search products"
                        />
                        <button type="submit">
                            Search <span aria-hidden="true">↗</span>
                        </button>
                    </form>

                    <nav
                        className="account-nav"
                        aria-label="Account navigation"
                    >
                        {user ? (
                            <>
                                <Link to="/account/orders">My Orders</Link>
                                {user.role === "admin" && (
                                    <>
                                        <Link to="/admin/products">
                                            Products
                                        </Link>
                                        <Link to="/admin/orders">Orders</Link>
                                    </>
                                )}
                                <span className="user-label">{user.name}</span>
                                <button
                                    className="nav-logout"
                                    type="button"
                                    onClick={() => void handleLogout()}
                                >
                                    Exit
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login">Login</Link>
                                <Link to="/register" className="nav-action">
                                    Create account
                                </Link>
                            </>
                        )}
                    </nav>
                </div>
            </header>

            <main className="site-main">
                <Outlet />
            </main>

            <footer className="site-footer">
                <p>
                    © {new Date().getFullYear()} Electro Shop{" "}
                    <span aria-hidden="true">·</span> Technology, made simple.
                </p>
            </footer>
        </div>
    );
}
