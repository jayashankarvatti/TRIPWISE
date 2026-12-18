import React, { useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { AIAssistantProvider, useAIAssistant } from './context/AIAssistantContext';
import { TopBar } from './components/TopBar';
import { AuthModal } from './components/AuthModal';
import { AIAssistant } from './components/ai/AIAssistant';
import { HomePage } from './pages/HomePage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { DestinationExplorerPage } from './pages/DestinationExplorerPage';
import { TripDetailsPage } from './pages/TripDetailsPage';
import { MyTripsPage } from './pages/MyTripsPage';
import { DestinationItem, PageRoute } from './types/tripwise';

function TripWiseShell() {
  const { setPageContext } = useAIAssistant();
  const [activePage, setActivePage] = useState<PageRoute>('home');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [plannerDestination, setPlannerDestination] = useState<string>('');
  const [destinations, setDestinations] = useState<DestinationItem[]>([]);

  useEffect(() => {
    fetch('/api/destinations')
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.destinations)) {
          setDestinations(data.destinations);
        }
      })
      .catch(() => {
        // Ignore initial load error
      });
  }, []);

  const handleNavigate = (page: PageRoute) => {
    setActivePage(page);
    setPageContext({
      page,
      destination: page === 'planner' ? plannerDestination || undefined : undefined,
      tripId: page === 'trip-details' ? selectedTripId || undefined : undefined,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDestinationForPlanner = (destName: string) => {
    setPlannerDestination(destName);
    setActivePage('planner');
    setPageContext({ page: 'planner', destination: destName });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTrip = (tripId: string) => {
    setSelectedTripId(tripId);
    setActivePage('trip-details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <TopBar activePage={activePage} onNavigate={handleNavigate} />

      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage
            destinations={destinations}
            onNavigate={handleNavigate}
            onSelectDestinationForPlanner={handleSelectDestinationForPlanner}
          />
        )}
        {activePage === 'planner' && (
          <TripPlannerPage
            destinations={destinations}
            initialDestination={plannerDestination}
            onTripCreated={handleOpenTrip}
            onNavigate={handleNavigate}
          />
        )}
        {activePage === 'explore' && (
          <DestinationExplorerPage
            destinations={destinations}
            onSelectForPlanner={handleSelectDestinationForPlanner}
          />
        )}
        {activePage === 'trips' && (
          <MyTripsPage onOpenTrip={handleOpenTrip} onNavigate={handleNavigate} />
        )}
        {activePage === 'trip-details' && selectedTripId && (
          <TripDetailsPage
            tripId={selectedTripId}
            onBack={() => handleNavigate('trips')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div>TripWise · Smart Multi-Agent Travel Planner</div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleNavigate('explore')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Destinations
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('planner')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Trip Planner
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('trips')}
              className="hover:text-slate-900 cursor-pointer"
            >
              My Trips
            </button>
          </div>
        </div>
      </footer>

      <AuthModal />
      <AIAssistant onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AIAssistantProvider>
        <TripWiseShell />
      </AIAssistantProvider>
    </AuthProvider>
  );
}
