import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./auth/AuthContext";
import { App } from "./App";

const queryClient = new QueryClient({
    //creates cache for all queries.
    defaultOptions: {
        queries: {
            retry: 1, //retry once if the query fails
            refetchOnWindowFocus: false, //do not refetch the query when the window is focused
        },
    },
});

createRoot(document.getElementById("root")!).render(
    //createRoot - connects the react virtual dom to real dom.
    //! - non-null assertion operator - tells typescript that the value will not be null or undefined (TRUST ME BRO)
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <AuthProvider>
                    <App />
                </AuthProvider>
            </BrowserRouter>
        </QueryClientProvider>
    </StrictMode>,
);
