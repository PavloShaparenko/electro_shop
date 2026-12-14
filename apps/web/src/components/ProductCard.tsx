import { Link } from "react-router-dom";
import type { ProductCard as Product } from "../types/api";
import { formatPrice } from "../utils";
import "./../styles/electro-shop.css";
export function ProductCard({ product }: { product: Product }) {
    return (
        <article className="product-card">
            <Link
                to={`/products/${product.slug}`}
                className="product-card-link"
                aria-label={`View ${product.name}`}
            >
                <div className="product-card-media">
                    {product.imageUrl ? (
                        <img
                            src={product.imageUrl}
                            alt={product.name}
                            loading="lazy"
                        />
                    ) : (
                        <div
                            className="product-card-placeholder"
                            aria-hidden="true"
                        >
                            <span>ES</span>
                        </div>
                    )}
                    <span
                        className={`stock-badge ${product.inStock ? "is-in-stock" : "is-out-of-stock"}`}
                    >
                        <span className="stock-indicator" aria-hidden="true" />
                        {product.inStock ? "In stock" : "Out of stock"}
                    </span>
                    <span className="product-card-open" aria-hidden="true">
                        ↗
                    </span>
                </div>

                <div className="product-card-body">
                    {product.brand && (
                        <span className="product-brand">
                            {product.brand.name}
                        </span>
                    )}
                    <h3>{product.name}</h3>
                    <div className="product-card-pricing">
                        <span className="product-price">
                            {formatPrice(product.price)}
                        </span>
                        {product.oldPrice !== null && (
                            <del className="product-old-price">
                                {formatPrice(product.oldPrice)}
                            </del>
                        )}
                    </div>
                </div>
            </Link>
        </article>
    );
}
