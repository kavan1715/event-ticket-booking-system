import {
  AlertCircle,
  Armchair,
  CalendarDays,
  CheckCircle2,
  Layers,
  Loader2,
  Pencil,
  Plus,
  PlusCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { EventFormModal } from '../components/EventFormModal';
import { extractApiErrorMessage } from '../services/api';
import { eventsService } from '../services/events.service';
import type { Event } from '../types';
import { formatEventDateTime } from '../utils/format';
import { formatCurrency } from '../utils/formatCurrency';

export function AdminDashboardPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<Event | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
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
    void loadEvents();
  }, [loadEvents]);

  const kpis = useMemo(() => {
    const totalSeats = events.reduce((sum, evt) => sum + evt.seatsAvailable, 0);
    const activeCategories = new Set(events.map((evt) => evt.category.toLowerCase())).size;
    return {
      totalEvents: events.length,
      totalSeats,
      activeCategories,
    };
  }, [events]);

  const handleOpenCreate = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditingEvent(null);
    setFormModalOpen(true);
  };

  const handleOpenEdit = (event: Event) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditingEvent(event);
    setFormModalOpen(true);
  };

  const handleFormSuccess = (savedEvent: Event, mode: 'create' | 'edit') => {
    if (mode === 'create') {
      setEvents((prev) =>
        [...prev, savedEvent].sort(
          (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
        ),
      );
      setSuccessMessage(`Created event "${savedEvent.name}" (${savedEvent.eventCode}).`);
    } else {
      setEvents((prev) => prev.map((item) => (item.id === savedEvent.id ? savedEvent : item)));
      setSuccessMessage(`Updated event "${savedEvent.name}".`);
    }
    setFormModalOpen(false);
    setEditingEvent(null);
  };

  const handleSeatsSuccess = (updatedEvent: Event) => {
    setEvents((prev) => prev.map((item) => (item.id === updatedEvent.id ? updatedEvent : item)));
    setSeatsEvent(null);
    setSuccessMessage(
      `Updated "${updatedEvent.name}" — ${updatedEvent.seatsAvailable} seats now available.`,
    );
  };

  const handleDeleteConfirm = async (eventId: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setDeletingId(eventId);

    try {
      await eventsService.deleteEvent(eventId);
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
      setConfirmDeleteId(null);
      setSuccessMessage('Event deleted successfully.');
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error));
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A96B]/40 bg-[#F3ECE0] px-3 py-1 text-xs font-semibold text-[#111111] dark:bg-[#252525] dark:text-[#C8A96B]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#C8A96B]" />
            <span>Administrator Workspace</span>
          </div>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#111111] dark:text-[#F7F6F2]">
            Admin Panel
          </h1>
          <p className="mt-1 text-sm text-[#555555] dark:text-[#A8A59E]">
            Create, edit, delete events, and manage seat inventory across categories.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111111] px-4 py-2.5 text-sm font-semibold text-[#F7F6F2] shadow-xs transition-colors hover:bg-[#C8A96B] hover:text-[#111111] dark:bg-[#C8A96B] dark:text-[#111111] dark:hover:bg-[#B89758]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Event</span>
        </button>
      </div>

      {/* KPI Stat Cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E0DB] bg-white p-5 shadow-xs dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-[#858585] uppercase">
              Total Upcoming Events
            </p>
            <CalendarDays className="h-4 w-4 text-[#C8A96B]" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#111111] dark:text-[#F7F6F2]">
            {kpis.totalEvents}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E0DB] bg-white p-5 shadow-xs dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-[#858585] uppercase">
              Total Available Seats
            </p>
            <Armchair className="h-4 w-4 text-[#C8A96B]" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#111111] dark:text-[#C8A96B]">
            {kpis.totalSeats}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E0DB] bg-white p-5 shadow-xs dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-[#858585] uppercase">
              Active Categories
            </p>
            <Layers className="h-4 w-4 text-[#C8A96B]" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#111111] dark:text-[#F7F6F2]">
            {kpis.activeCategories}
          </p>
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-[#E2E0DB] bg-white p-8 text-center text-sm text-[#858585] dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
          Loading events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E0DB] bg-white px-6 py-16 text-center dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
          <h2 className="font-display text-xl font-bold text-[#111111] dark:text-[#F7F6F2]">
            No upcoming events
          </h2>
          <p className="mt-1.5 text-sm text-[#555555] dark:text-[#A8A59E]">
            Click &ldquo;Create Event&rdquo; to publish your first event.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E2E0DB] bg-white shadow-xs dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E0DB] text-left text-sm dark:divide-[#2E2E2E]">
              <thead className="bg-[#FAF7F0] text-xs font-semibold tracking-wider text-[#555555] uppercase dark:bg-[#252525] dark:text-[#A8A59E]">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Date &amp; Venue</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Seats</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E0DB] dark:divide-[#2E2E2E]">
                {events.map((event) => {
                  const isConfirmingDelete = confirmDeleteId === event.id;
                  const isDeleting = deletingId === event.id;

                  return (
                    <tr
                      key={event.id}
                      className="transition-colors hover:bg-[#FAF7F0]/70 dark:hover:bg-[#252525]/60"
                    >
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-semibold text-[#8A6D35] dark:text-[#C8A96B]">
                          {event.eventCode}
                        </p>
                        <p className="mt-0.5 font-semibold text-[#111111] dark:text-[#F7F6F2]">
                          {event.name}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full border border-[#E2E0DB] bg-[#FAF7F0] px-2.5 py-0.5 text-xs font-medium text-[#555555] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]">
                          {event.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-[#555555] dark:text-[#A8A59E]">
                        <p>{formatEventDateTime(event.dateTime)}</p>
                        <p className="text-xs text-[#858585]">{event.venue}</p>
                      </td>
                      <td className="px-5 py-4 font-semibold tabular-nums text-[#111111] dark:text-[#F7F6F2]">
                        {formatCurrency(event.ticketPrice)}
                      </td>
                      <td className="px-5 py-4 font-semibold tabular-nums text-[#111111] dark:text-[#C8A96B]">
                        {event.seatsAvailable}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDeleteConfirm(event.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                            >
                              {isDeleting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <span>Confirm Delete</span>
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[#E2E0DB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSeatsEvent(event)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#C8A96B]/40 bg-[#F3ECE0] px-2.5 py-1.5 text-xs font-semibold text-[#111111] transition-colors hover:border-[#C8A96B] hover:bg-[#C8A96B]/25 dark:bg-[#252525] dark:text-[#C8A96B]"
                            >
                              <PlusCircle className="h-3.5 w-3.5 text-[#C8A96B]" />
                              <span>Add Seats</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(event)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E0DB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] hover:border-[#C8A96B] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(event.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formModalOpen && (
        <EventFormModal
          eventToEdit={editingEvent}
          onClose={() => {
            setFormModalOpen(false);
            setEditingEvent(null);
          }}
          onSuccess={handleFormSuccess}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onSuccess={handleSeatsSuccess}
        />
      )}
    </section>
  );
}
