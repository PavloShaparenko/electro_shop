import type { ReactNode } from "react";
import "./../styles/electro-shop.css";
export function QueryState({
    isLoading,
    error,
    children,
}: {
    isLoading: boolean;
    error: Error | null;
    children: ReactNode;
}) {
    if (isLoading) {
        return (
            <div
                className="query-state query-state-loading"
                role="status"
                aria-live="polite"
            >
                <span className="loading-spinner" aria-hidden="true" />
                <span>Loading your experience...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="query-state query-state-error" role="alert">
                <span className="query-state-icon" aria-hidden="true">
                    !
                </span>
                <div>
                    <strong>Something went wrong</strong>
                    <p>{error.message}</p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
