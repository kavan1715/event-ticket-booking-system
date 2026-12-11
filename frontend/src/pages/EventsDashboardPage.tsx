import { AlertCircle, CalendarX2, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { EventSearchFilter } from '../components/EventSearchFilter';
import { extractApiErrorMessage } from '../services/api';
import { eventsService } from '../services/events.service';
import type { Booking, Event, SearchEventsParams } from '../types';

export function EventsDashboardPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isFiltered, setIsFiltered] = useState(false);

  const fetchUpcomingEvents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setIsFiltered(false);

    try {
      const data = await eventsService.getUpcomingEvents();
      setEvents(data);
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUpcomingEvents();
  }, [fetchUpcomingEvents]);

  const handleSearch = async (params: SearchEventsParams) => {
    const hasAnyFilter = Object.values(params).some(
      (value) => value !== undefined && value !== '',
    );

    if (!hasAnyFilter) {
      await fetchUpcomingEvents();
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setIsFiltered(true);

    try {
      const data = await eventsService.searchEvents(params);
      setEvents(data);
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookingSuccess = (booking: Booking) => {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === booking.eventId
          ? {
              ...item,
              seatsAvailable: Math.max(0, item.seatsAvailable - booking.tickets),
            }
          : item,
      ),
    );
    setSelectedEvent((prev) =>
      prev && prev.id === booking.eventId
        ? { ...prev, seatsAvailable: Math.max(0, prev.seatsAvailable - booking.tickets) }
        : prev,
    );
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Header */}
      <div className="mb-8 rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 p-8 text-white shadow-md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Live Experiences</span>
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">Upcoming Events</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-indigo-100">
              Explore upcoming concerts, conferences, sports fixtures, and theatre shows. Book
              your seats instantly with live availability.
            </p>
          </div>
          {!isLoading && (
            <div className="rounded-2xl bg-white/15 px-5 py-3 text-center backdrop-blur-xs">
              <p className="text-2xl font-bold">{events.length}</p>
              <p className="text-xs font-medium text-indigo-100">
                {isFiltered ? 'Matching Events' : 'Events Available'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mb-8">
        <EventSearchFilter
          onSearch={handleSearch}
          onReset={fetchUpcomingEvents}
          isLoading={isLoading}
        />
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Loading events"
        >
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="mb-4 flex justify-between">
                <div className="h-5 w-24 rounded bg-slate-200" />
                <div className="h-5 w-16 rounded-full bg-slate-200" />
              </div>
              <div className="h-6 w-3/4 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-full rounded bg-slate-100" />
              <div className="mt-6 h-4 w-2/3 rounded bg-slate-100" />
              <div className="mt-12 h-10 w-full rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <CalendarX2 className="mx-auto h-12 w-12 text-slate-400" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900">No events found</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {isFiltered
              ? 'No upcoming events matched your search filters. Try adjusting or resetting them.'
              : 'There are no upcoming events scheduled right now.'}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={fetchUpcomingEvents}
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBookingSuccess={handleBookingSuccess}
        />
      )}
    </section>
  );
}
