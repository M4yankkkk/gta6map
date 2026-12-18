import { useEffect } from "react";
import { DIRECTORY } from "../lib/competition/demoAccounts";
import { DEMO_STORAGE_KEY } from "../lib/competition/mockAdapter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import { router } from "./router";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

export function App() {
  useEffect(() => {
    function syncDemo(event: StorageEvent) {
      if (event.key === DIRECTORY || event.key?.startsWith(DEMO_STORAGE_KEY)) {
        void queryClient.invalidateQueries();
      }
    }
    window.addEventListener("storage", syncDemo);
    return () => window.removeEventListener("storage", syncDemo);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}

