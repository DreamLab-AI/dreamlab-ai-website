import { Suspense } from "react";
import { lazyWithReload } from "@/lib/lazy-reload";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { RouteLoader } from "@/components/RouteLoader";
import { AIChatFab } from "@/components/AIChatFab";
import { RouteErrorBoundary } from "@/components/ErrorBoundary";

// Lazy load all route components for code splitting
const Index = lazyWithReload(() => import("./pages/Index"));
const NotFound = lazyWithReload(() => import("./pages/NotFound"));
const Privacy = lazyWithReload(() => import("./pages/Privacy"));
const Team = lazyWithReload(() => import("./pages/Team"));
const Contact = lazyWithReload(() => import("./pages/Contact"));
const WorkshopPage = lazyWithReload(() => import("./pages/WorkshopPage"));
const WorkshopIndex = lazyWithReload(() => import("./pages/WorkshopIndex"));
const Programmes = lazyWithReload(() => import("./pages/Programmes"));
const AgentSecurity = lazyWithReload(() => import("./pages/AgentSecurity"));
const CoCreate = lazyWithReload(() => import("./pages/CoCreate"));
const Research = lazyWithReload(() => import("./pages/Research"));
const Ecosystem = lazyWithReload(() => import("./pages/Ecosystem"));
const Testimonials = lazyWithReload(() => import("./pages/Testimonials"));
const Ventures = lazyWithReload(() => import("./pages/Ventures"));
const ChainMirror = lazyWithReload(() => import("./pages/ChainMirror"));
const ClickThrough = lazyWithReload(() => import("./pages/ClickThrough"));

/**
 * The root application component.
 * Sets up essential context providers (Tooltip, Sonner toaster)
 * and defines the main application routing using React Router.
 */
const App = () => (
  <TooltipProvider>
    <Sonner />
    {/* React Router 7: the v6 future flags (v7_startTransition, v7_relativeSplatPath)
        are now the default behaviour and the props no longer exist. */}
    <BrowserRouter>
      {/* Sprint v9 D3: RouteErrorBoundary contains route-level crashes so a
          single failed lazy chunk does not white-screen the entire SPA. */}
      <RouteErrorBoundary>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/programmes" element={<Programmes />} />
            <Route path="/agent-security" element={<AgentSecurity />} />
            <Route path="/co-create" element={<CoCreate />} />
            <Route path="/research" element={<Research />} />
            <Route path="/ecosystem" element={<Ecosystem />} />
            <Route path="/team" element={<Team />} />

            {/* Workshop Routes */}
            <Route path="/workshops" element={<WorkshopIndex />} />
            <Route path="/workshops/:workshopId" element={<WorkshopPage />} />
            <Route path="/workshops/:workshopId/:pageSlug" element={<WorkshopPage />} />

            <Route path="/testimonials" element={<Testimonials />} />

            <Route path="/ventures" element={<Ventures />} />
            <Route path="/chain" element={<ChainMirror />} />
            {/* Click Through partner landing — reached from the printed flyer's QR code; noindex, not in the sitemap */}
            <Route path="/clickthrough" element={<ClickThrough />} />

            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy" element={<Privacy />} />

            {/* Legacy redirects — old routes point to new equivalents */}
            <Route path="/residential-training" element={<Navigate to="/programmes" replace />} />
            <Route path="/masterclass" element={<Navigate to="/programmes" replace />} />
            <Route path="/system-design" element={<Navigate to="/research" replace />} />
            <Route path="/research-paper" element={<Navigate to="/research" replace />} />
            <Route path="/work" element={<Navigate to="/research" replace />} />

            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </BrowserRouter>
    <AIChatFab />
  </TooltipProvider>
);

export default App;
