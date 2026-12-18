import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAIAssistant } from '../context/AIAssistantContext';
import { AgentExecutionLog, PageRoute, TripRecord } from '../types/tripwise';

interface MyTripsPageProps {
  onOpenTrip: (tripId: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function MyTripsPage({ onOpenTrip, onNavigate }: MyTripsPageProps) {
  const { user, token, authFetch, setAuthModalOpen, startGuestSession } = useAuth();
  const { setOnTripSavedCallback } = useAIAssistant();

  const [trips, setTrips] = useState<TripRecord[]>([]);
  const [executions, setExecutions] = useState<AgentExecutionLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewTab, setViewTab] = useState<'trips' | 'telemetry'>('trips');

  const fetchData = useCallback(async () => {
    if (!token) {
      setTrips([]);
      setExecutions([]);
      return;
    }
    setLoading(true);
    try {
      const [tripsRes, execRes] = await Promise.all([
        authFetch('/api/trips'),
        authFetch('/api/ai/executions'),
      ]);
      if (tripsRes.ok) {
        const d = await tripsRes.json();
        setTrips(d.trips || []);
      }
      if (execRes.ok) {
        const e = await execRes.json();
        setExecutions(e.executions || []);
      }
    } finally {
      setLoading(false);
    }
  }, [authFetch, token]);

  useEffect(() => {
    void fetchData();
    setOnTripSavedCallback(() => () => void fetchData());
    return () => setOnTripSavedCallback(null);
  }, [fetchData, setOnTripSavedCallback]);

  const handleDeleteTrip = async (tripId: string) => {
    const res = await authFetch(`/api/trips/${tripId}`, { method: 'DELETE' });
    if (res.ok) {
      setTrips((prev) => prev.filter((t) => t._id !== tripId));
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">
          My Saved Trips
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Sign in or launch an isolated Guest Traveler session to save AI-generated trips, track
          expenses, and inspect agent execution logs.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-5 py-2.5 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
          >
            Sign In / Register
          </button>
          <button
            type="button"
            onClick={() => void startGuestSession()}
            className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Start Guest Session with Sample Trip
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">
            My Trips & Orchestrator Logs
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Signed in as {user.name} ({user.email}) · All plans are strictly user-scoped in MongoDB.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('planner')}
          className="px-4 py-2 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
        >
          Create New Trip
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setViewTab('trips')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            viewTab === 'trips' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Saved Trips ({trips.length})
        </button>
        <button
          type="button"
          onClick={() => setViewTab('telemetry')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            viewTab === 'telemetry' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Agent Execution History ({executions.length})
        </button>
      </div>

      {loading && <div className="h-32 bg-slate-100 rounded-xl animate-pulse" />}

      {!loading && viewTab === 'trips' && (
        <>
          {trips.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-slate-600">
                No saved trips yet. Use the Smart Trip Planner or AI Assistant to generate and
                confirm your first itinerary.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="px-4 py-2 text-xs font-medium text-white bg-sky-700 rounded-lg cursor-pointer"
              >
                Open Trip Planner
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {trips.map((trip) => (
                <article
                  key={trip._id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="text-xs text-slate-500 capitalize">
                      {trip.destinationName} · {trip.durationDays} days · {trip.travelers}{' '}
                      traveler{trip.travelers > 1 ? 's' : ''}
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900 font-display mt-1">
                      {trip.title}
                    </h2>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs py-2 border-y border-slate-100">
                      <div>
                        <div className="text-slate-500">Estimated Total</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          ₹{trip.expenses.total.toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Budget Target</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          ₹{trip.budgetLimit.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenTrip(trip._id)}
                      className="flex-1 py-2 px-3 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                    >
                      Open Workspace
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTrip(trip._id)}
                      aria-label={`Delete ${trip.title}`}
                      className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {!loading && viewTab === 'telemetry' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {executions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No agent executions recorded yet. Send a message in the AI Assistant or run the Trip
              Planner.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-medium">Agent</th>
                    <th className="py-3 px-4 font-medium">Intent</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Duration</th>
                    <th className="py-3 px-4 font-medium">Output Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {executions.map((ex) => (
                    <tr key={ex._id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {ex.agentName}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {ex.intent}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={
                            ex.executionStatus === 'success'
                              ? 'text-emerald-700 font-medium'
                              : ex.executionStatus === 'fallback'
                                ? 'text-amber-700 font-medium'
                                : 'text-red-700 font-medium'
                          }
                        >
                          {ex.executionStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {ex.executionDuration} ms
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 max-w-md truncate">
                        {ex.outputSummary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
