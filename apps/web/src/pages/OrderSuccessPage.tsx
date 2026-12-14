import { Link, useSearchParams } from "react-router-dom";
import "./../styles/electro-shop.css";
export function OrderSuccessPage() {
    const [params] = useSearchParams();
    return (
        <section className="page-container order-success-page">
            <div className="order-success-card">
                <div className="success-checkmark" aria-hidden="true">
                    <span>✓</span>
                </div>
                <span className="eyebrow">THANK YOU FOR YOUR ORDER</span>
                <h1>
                    It's official.
                    <br />
                    <span>Your order is placed.</span>
                </h1>
                <p className="order-success-description">
                    We've received your order and are getting things ready. Keep
                    your order number handy for future reference.
                </p>
                <div className="order-number-box">
                    <span>YOUR ORDER NUMBER</span>
                    <strong>{params.get("number") || "—"}</strong>
                </div>
                <div className="order-success-reminder">
                    <span aria-hidden="true">ⓘ</span>
                    <p>
                        Save your order number. Guest orders are not displayed
                        in your account.
                    </p>
                </div>
                <Link
                    className="button-primary order-success-button"
                    to="/catalog"
                >
                    Back to catalog <span aria-hidden="true">→</span>
                </Link>
                <div className="order-success-decoration" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                </div>
            </div>
        </section>
    );
}
