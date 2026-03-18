import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Toaster } from "react-hot-toast";
import ErrorBoundary from "./components/ErrorBoundary";
import Layout from "./components/Layout";
import ResearchLauncher from "./pages/ResearchLauncher";
import ReportList from "./pages/ReportList";
import ReportView from "./pages/ReportView";
import OpportunitiesTracker from "./pages/OpportunitiesTracker";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Tooltip.Provider delayDuration={300}>
        <ErrorBoundary>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<ResearchLauncher />} />
                <Route path="/reports" element={<ReportList />} />
                <Route path="/reports/:id" element={<ReportView />} />
                <Route path="/opportunities" element={<OpportunitiesTracker />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ErrorBoundary>
        <div aria-live="polite" aria-atomic="false">
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "var(--surface)",
                color: "var(--text)",
                border: "1px solid var(--border)",
                borderRadius: 6,
                fontSize: 14,
              },
            }}
          />
        </div>
      </Tooltip.Provider>
    </QueryClientProvider>
  );
}
