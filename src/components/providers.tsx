"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RealtimeProvider } from "@upstash/realtime/client";
import React from "react";

export function Providers({ children }: { children: React.ReactNode }) {
    const [queryClient] = React.useState(() => new QueryClient());

    return (
        <RealtimeProvider>
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
        </RealtimeProvider>
    );
}
