import type { FormEvent } from "react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { getErrorMessage } from "../utils";

export function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setPending(true);
        const form = new FormData(event.currentTarget);
        try {
            await login(
                String(form.get("email")),
                String(form.get("password")),
            );
            const target =
                (location.state as { from?: string } | null)?.from ||
                "/account/orders";
            navigate(target, { replace: true });
        } catch (reason) {
            setError(getErrorMessage(reason));
        } finally {
            setPending(false);
        }
    }

    return (
        <section className="page-container auth-page">
            <div className="auth-showcase">
                <span className="eyebrow">WELCOME BACK</span>
                <h1>
                    Good to see
                    <br />
                    <span>you again.</span>
                </h1>
                <p>
                    Sign in to track your orders, manage your account and keep
                    your favourite tech within reach.
                </p>
                <div className="auth-showcase-art" aria-hidden="true">
                    <div className="auth-orbit auth-orbit-one" />
                    <div className="auth-orbit auth-orbit-two" />
                    <div className="auth-glass-device">
                        <span>ES</span>
                    </div>
                    <span className="auth-floating-chip chip-one">
                        SECURE ACCOUNT
                    </span>
                    <span className="auth-floating-chip chip-two">
                        TECH. MADE SIMPLE.
                    </span>
                </div>
                <div className="auth-trust-row">
                    <span>
                        <i /> Secure sign in
                    </span>
                    <span>
                        <i /> Order tracking
                    </span>
                </div>
            </div>

            <div className="auth-panel auth-form-panel">
                <div className="auth-form-heading">
                    <span className="section-kicker">
                        YOUR ELECTRO SHOP ACCOUNT
                    </span>
                    <h2>Sign in</h2>
                    <p>Enter your details to continue.</p>
                </div>
                <form className="auth-form" onSubmit={submit}>
                    <label className="form-field">
                        <span>Email address</span>
                        <input
                            name="email"
                            type="email"
                            placeholder="you@example.com"
                            autoComplete="email"
                            required
                        />
                    </label>
                    <label className="form-field">
                        <span>Password</span>
                        <input
                            name="password"
                            type="password"
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            required
                        />
                    </label>
                    <button
                        className="button-primary auth-submit"
                        type="submit"
                        disabled={pending}
                    >
                        {pending ? "Logging in..." : "Sign in to your account"}
                        <span aria-hidden="true">↗</span>
                    </button>
                    {error && (
                        <p className="form-error" role="alert">
                            {error}
                        </p>
                    )}
                </form>
                <p className="auth-switch">
                    Don't have an account?{" "}
                    <Link to="/register">Create one</Link>
                </p>
                <div className="auth-secure-note">
                    <span aria-hidden="true">⌑</span> Your account details are
                    protected.
                </div>
            </div>
        </section>
    );
}

export function RegisterPage() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setPending(true);
        const form = new FormData(event.currentTarget);
        try {
            await register({
                name: String(form.get("name")),
                email: String(form.get("email")),
                password: String(form.get("password")),
                phone: String(form.get("phone") || ""),
            });
            navigate("/account/orders", { replace: true });
        } catch (reason) {
            setError(getErrorMessage(reason));
        } finally {
            setPending(false);
        }
    }

    return (
        <section className="page-container auth-page auth-register-page">
            <div className="auth-showcase">
                <span className="eyebrow">JOIN THE COMMUNITY</span>
                <h1>
                    Your next
                    <br />
                    <span>upgrade starts here.</span>
                </h1>
                <p>
                    Create an account for a smoother shopping experience and
                    easy access to your order history.
                </p>
                <div className="auth-showcase-art" aria-hidden="true">
                    <div className="auth-orbit auth-orbit-one" />
                    <div className="auth-orbit auth-orbit-two" />
                    <div className="auth-glass-device">
                        <span>ES</span>
                    </div>
                    <span className="auth-floating-chip chip-one">
                        NEW POSSIBILITIES
                    </span>
                    <span className="auth-floating-chip chip-two">
                        YOUR TECH SPACE
                    </span>
                </div>
                <div className="auth-trust-row">
                    <span>
                        <i /> Fast checkout
                    </span>
                    <span>
                        <i /> All orders in one place
                    </span>
                </div>
            </div>

            <div className="auth-panel auth-form-panel">
                <div className="auth-form-heading">
                    <span className="section-kicker">GET STARTED</span>
                    <h2>Create account</h2>
                    <p>It only takes a moment to get set up.</p>
                </div>
                <form className="auth-form" onSubmit={submit}>
                    <label className="form-field">
                        <span>Full name</span>
                        <input
                            name="name"
                            placeholder="Your name"
                            autoComplete="name"
                            required
                            maxLength={100}
                        />
                    </label>
                    <label className="form-field">
                        <span>Email address</span>
                        <input
                            name="email"
                            type="email"
                            placeholder="you@example.com"
                            autoComplete="email"
                            required
                            maxLength={254}
                        />
                    </label>
                    <label className="form-field">
                        <span>
                            Phone number <small>Optional</small>
                        </span>
                        <input
                            name="phone"
                            type="tel"
                            placeholder="+48 000 000 000"
                            autoComplete="tel"
                            maxLength={32}
                        />
                    </label>
                    <label className="form-field">
                        <span>Password</span>
                        <input
                            name="password"
                            type="password"
                            placeholder="At least 8 characters"
                            autoComplete="new-password"
                            required
                            minLength={8}
                            maxLength={128}
                        />
                    </label>
                    <button
                        className="button-primary auth-submit"
                        type="submit"
                        disabled={pending}
                    >
                        {pending
                            ? "Creating account..."
                            : "Create your account"}
                        <span aria-hidden="true">↗</span>
                    </button>
                    {error && (
                        <p className="form-error" role="alert">
                            {error}
                        </p>
                    )}
                </form>
                <p className="auth-switch">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
                <div className="auth-secure-note">
                    <span aria-hidden="true">⌑</span> Your account details are
                    protected.
                </div>
            </div>
        </section>
    );
}
