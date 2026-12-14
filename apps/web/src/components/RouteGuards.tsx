import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../auth/AuthContext";
import "./../styles/electro-shop.css";
function SessionCheck() {
    return (
        <div
            className="query-state query-state-loading session-check"
            role="status"
            aria-live="polite"
        >
            <span className="loading-spinner" aria-hidden="true" />
            <span>Checking your session...</span>
        </div>
    );
}

export function RequireAuth({ children }: { children: ReactNode }) {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) return <SessionCheck />;
    if (!user) {
        return (
            <Navigate to="/login" replace state={{ from: location.pathname }} />
        );
    }

    return children;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
    const { user, isLoading } = useAuth();

    if (isLoading) return <SessionCheck />;
    if (!user) return <Navigate to="/login" replace />;
    if (user.role !== "admin") return <Navigate to="/" replace />;

    return children;
}
