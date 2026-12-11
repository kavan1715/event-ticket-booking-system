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
      {/* Editorial Hero Banner */}
      <div className="relative mb-8 overflow-hidden rounded-3xl border border-[#2E2E2E] bg-[#111111] p-8 text-[#F7F6F2] shadow-md dark:bg-[#1A1A1A]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#C8A96B]/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#1A1A1A] px-3 py-1 text-xs font-semibold tracking-wider text-[#C8A96B] uppercase dark:bg-[#252525]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Curated Experiences</span>
            </div>
            <h1 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Upcoming Events
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A8A59E]">
              Explore upcoming concerts, engineering summits, sports fixtures, and intimate
              theatre productions with real-time seat availability.
            </p>
          </div>
          {!isLoading && (
            <div className="rounded-2xl border border-[#C8A96B]/40 bg-[#1A1A1A]/90 px-6 py-3.5 text-center dark:bg-[#252525]">
              <p className="text-3xl font-bold tabular-nums text-[#C8A96B]">{events.length}</p>
              <p className="text-xs font-medium text-[#A8A59E]">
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
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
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
              className="h-80 animate-pulse rounded-2xl border border-[#E2E0DB] bg-white p-6 dark:border-[#2E2E2E] dark:bg-[#1A1A1A]"
            >
              <div className="mb-4 flex justify-between">
                <div className="h-5 w-24 rounded bg-[#F3ECE0] dark:bg-[#252525]" />
                <div className="h-5 w-16 rounded-full bg-[#F3ECE0] dark:bg-[#252525]" />
              </div>
              <div className="h-6 w-3/4 rounded bg-[#F3ECE0] dark:bg-[#252525]" />
              <div className="mt-3 h-4 w-full rounded bg-[#FAF7F0] dark:bg-[#252525]" />
              <div className="mt-6 h-4 w-2/3 rounded bg-[#FAF7F0] dark:bg-[#252525]" />
              <div className="mt-16 h-10 w-full rounded-xl bg-[#F3ECE0] dark:bg-[#252525]" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E0DB] bg-white px-6 py-16 text-center dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
          <CalendarX2 className="mx-auto h-12 w-12 text-[#C8A96B]" />
          <h2 className="font-display mt-4 text-xl font-bold text-[#111111] dark:text-[#F7F6F2]">
            No events found
          </h2>
          <p className="mt-1.5 text-sm text-[#555555] dark:text-[#A8A59E]">
            {isFiltered
              ? 'No upcoming events matched your search filters. Try adjusting or resetting them.'
              : 'There are no upcoming events scheduled right now.'}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={fetchUpcomingEvents}
              className="mt-5 rounded-xl bg-[#111111] px-4 py-2 text-sm font-semibold text-[#F7F6F2] hover:bg-[#C8A96B] hover:text-[#111111] dark:bg-[#C8A96B] dark:text-[#111111]"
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
