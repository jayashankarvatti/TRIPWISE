import React from 'react';
import { useAuth } from '../context/AuthContext';
import { PageRoute } from '../types/tripwise';

interface TopBarProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

export function TopBar({ activePage, onNavigate }: TopBarProps) {
  const { user, setAuthModalOpen, logout } = useAuth();

  const navItems: Array<{ id: PageRoute; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'planner', label: 'Trip Planner' },
    { id: 'explore', label: 'Destinations' },
    { id: 'trips', label: 'My Trips' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="text-xl font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700"
        >
          TripWise
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const active =
              activePage === item.id ||
              (activePage === 'trip-details' && item.id === 'trips');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 ${
                  active
                    ? 'text-sky-700 border-sky-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-sm text-slate-600 truncate max-w-[140px]">
                {user.name}
              </span>
              <button
                type="button"
                onClick={logout}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto">
        {navItems.map((item) => {
          const active =
            activePage === item.id ||
            (activePage === 'trip-details' && item.id === 'trips');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-medium px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 ${
                active ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
