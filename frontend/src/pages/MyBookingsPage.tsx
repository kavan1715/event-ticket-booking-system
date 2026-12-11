import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Tag,
  Ticket,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../services/api';
import { bookingsService } from '../services/bookings.service';
import type { Booking } from '../types';
import { formatEventDateTime } from '../utils/format';
import { formatCurrency } from '../utils/formatCurrency';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await bookingsService.getMyBookings();
      setBookings(data);
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async (bookingId: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setCancellingId(bookingId);

    try {
      const updated = await bookingsService.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? { ...item, ...updated } : item)),
      );
      setConfirmingId(null);
      setSuccessMessage('Booking cancelled successfully. Your tickets have been returned.');
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111111] dark:text-[#F7F6F2]">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-[#555555] dark:text-[#A8A59E]">
            Review your ticket passes and cancel eligible reservations before the event starts.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E0DB] bg-white px-4 py-2 text-sm font-medium text-[#111111] transition-colors hover:border-[#C8A96B] dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-[#F7F6F2]"
        >
          <Ticket className="h-4 w-4 text-[#C8A96B]" />
          <span>Browse Events</span>
        </Link>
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
        <div className="space-y-4" aria-label="Loading bookings">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-[#E2E0DB] bg-white p-6 dark:border-[#2E2E2E] dark:bg-[#1A1A1A]"
            >
              <div className="h-5 w-48 rounded bg-[#F3ECE0] dark:bg-[#252525]" />
              <div className="mt-3 h-4 w-72 rounded bg-[#FAF7F0] dark:bg-[#252525]" />
              <div className="mt-6 h-4 w-40 rounded bg-[#FAF7F0] dark:bg-[#252525]" />
            </div>
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E0DB] bg-white px-6 py-16 text-center dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
          <Ticket className="mx-auto h-12 w-12 text-[#C8A96B]" />
          <h2 className="font-display mt-4 text-xl font-bold text-[#111111] dark:text-[#F7F6F2]">
            No bookings yet
          </h2>
          <p className="mt-1.5 text-sm text-[#555555] dark:text-[#A8A59E]">
            You haven&apos;t booked any event tickets yet. Explore upcoming events to get started.
          </p>
          <Link
            to="/events"
            className="mt-5 inline-flex items-center rounded-xl bg-[#111111] px-4 py-2 text-sm font-semibold text-[#F7F6F2] hover:bg-[#C8A96B] hover:text-[#111111] dark:bg-[#C8A96B] dark:text-[#111111]"
          >
            Explore Upcoming Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'CONFIRMED';
            const isFutureEvent = new Date(booking.event.dateTime).getTime() > Date.now();
            const canCancel = isConfirmed && isFutureEvent;
            const isConfirming = confirmingId === booking.id;
            const isCancelling = cancellingId === booking.id;

            return (
              <article
                key={booking.id}
                className="overflow-hidden rounded-2xl border border-[#E2E0DB] bg-white shadow-xs transition-colors hover:border-[#C8A96B]/60 dark:border-[#2E2E2E] dark:bg-[#1A1A1A]"
              >
                <div className="p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#F3ECE0] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#111111] dark:bg-[#252525] dark:text-[#C8A96B]">
                          <Tag className="h-3 w-3 text-[#C8A96B]" />
                          {booking.event.eventCode}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isConfirmed
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          }`}
                        >
                          {booking.status}
                        </span>
                        <span className="font-mono text-[11px] text-[#858585]">
                          ID: {booking.id.slice(0, 8)}
                        </span>
                      </div>

                      <h2 className="font-display text-xl font-bold text-[#111111] dark:text-[#F7F6F2]">
                        {booking.event.name}
                      </h2>

                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#555555] dark:text-[#A8A59E]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-[#C8A96B]" />
                          {formatEventDateTime(booking.event.dateTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-[#C8A96B]" />
                          {booking.event.venue}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-start gap-1 rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-4 py-3 sm:items-end dark:border-[#2E2E2E] dark:bg-[#252525]">
                      <p className="text-[11px] font-semibold tracking-wider text-[#858585] uppercase">
                        Total Paid
                      </p>
                      <p className="text-2xl font-bold tabular-nums text-[#111111] dark:text-[#C8A96B]">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                      <p className="text-xs font-medium text-[#555555] dark:text-[#A8A59E]">
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-dashed border-[#E2E0DB] bg-[#FAF7F0]/60 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#2E2E2E] dark:bg-[#252525]/60">
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#858585]">
                    <Clock className="h-3.5 w-3.5 text-[#C8A96B]" />
                    <span>Booked on {formatEventDateTime(booking.bookedAt)}</span>
                  </p>

                  {canCancel && (
                    <div>
                      {isConfirming ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-[#555555] dark:text-[#A8A59E]">
                            Cancel this booking?
                          </span>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => void handleConfirmCancel(booking.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            {isCancelling ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Cancelling...</span>
                              </>
                            ) : (
                              <span>Confirm Cancel</span>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => setConfirmingId(null)}
                            className="rounded-lg border border-[#E2E0DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111111] hover:border-[#C8A96B] dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-[#F7F6F2]"
                          >
                            Keep Booking
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingId(booking.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Cancel Booking</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
