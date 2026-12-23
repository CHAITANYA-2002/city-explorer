import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Home from "@/pages/Home";
import CitySelectionPage from "@/pages/CitySelectionPage";
import TripPreferencePage from "@/pages/TripPreferencePage";
import ItineraryPage from "@/pages/ItineraryPage";
import MapPage from "@/pages/MapPage";
import DayPlannerPage from "@/pages/DayPlannerPage";
import ContactPage from "@/pages/ContactPage";
import NotFound from "@/pages/not-found";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { TripProvider } from "@/contexts/TripContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export default function App() {
  const location = useLocation();

  return (
    <ErrorBoundary>
      <TooltipProvider>
        <Toaster />
        <TripProvider>
          {/*
            AnimatePresence wraps individual page wrappers keyed by pathname.
            mode="sync" (not "wait") so the new page starts mounting immediately
            instead of waiting for the old exit to finish — this keeps Leaflet
            and other heavy components from blocking navigation.
          */}
          <AnimatePresence mode="sync">
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
              <Route path="/cities" element={<PageWrapper><CitySelectionPage /></PageWrapper>} />
              <Route path="/trip" element={<PageWrapper><TripPreferencePage /></PageWrapper>} />
              <Route path="/itinerary" element={<PageWrapper><ItineraryPage /></PageWrapper>} />
              <Route path="/map" element={<PageWrapper><MapPage /></PageWrapper>} />
              <Route path="/planner" element={<PageWrapper><DayPlannerPage /></PageWrapper>} />
              <Route path="/contact" element={<PageWrapper><ContactPage /></PageWrapper>} />
              <Route path="*" element={<PageWrapper><NotFound /></PageWrapper>} />
            </Routes>
          </AnimatePresence>
        </TripProvider>
      </TooltipProvider>
    </ErrorBoundary>
  );
}

function PageWrapper({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduceMotion ? undefined : { opacity: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.25,
        ease: "easeInOut",
      }}
      className="w-full h-full overflow-hidden"
    >
      {children}
    </motion.div>
  );
}
