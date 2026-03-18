import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Layout from "./components/Layout";
import ResearchLauncher from "./pages/ResearchLauncher";
import ReportList from "./pages/ReportList";
import ReportView from "./pages/ReportView";
import OpportunitiesTracker from "./pages/OpportunitiesTracker";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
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
    </QueryClientProvider>
  );
}
