"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { env } from "@/lib/env";
import { useCacheOfOnePerson, useSessionEnd } from "@/lib/hooks/use-auth";
import { I18nProvider } from "@/lib/i18n/provider";

function SessionWatcher() {
  useSessionEnd();
  useCacheOfOnePerson();
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SessionWatcher />
      <I18nProvider>
        {children}
        {env.NEXT_PUBLIC_ENABLE_QUERY_DEVTOOLS && <ReactQueryDevtools />}
      </I18nProvider>
    </QueryClientProvider>
  );
}
