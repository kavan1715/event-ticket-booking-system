import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Ticket,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../services/api';
import { bookingsService } from '../services/bookings.service';
import type { Booking, Event } from '../types';
import { formatEventDateTime } from '../utils/format';
import { formatCurrency } from '../utils/formatCurrency';

interface BookingModalProps {
  event: Event;
  onClose: () => void;
  onBookingSuccess: (booking: Booking) => void;
}

export function BookingModal({ event, onClose, onBookingSuccess }: BookingModalProps) {
  const [tickets, setTickets] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const isQuantityValid =
    Number.isInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable;
  const totalPrice = isQuantityValid ? event.ticketPrice * tickets : 0;

  const updateTickets = (nextValue: number) => {
    setErrorMessage(null);
    if (Number.isNaN(nextValue)) {
      setTickets(1);
      return;
    }
    const clamped = Math.max(1, Math.min(event.seatsAvailable, Math.trunc(nextValue)));
    setTickets(clamped);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isQuantityValid) {
      setErrorMessage(`Please choose between 1 and ${event.seatsAvailable} tickets.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await bookingsService.bookEvent(event.id, tickets);
      setConfirmedBooking(booking);
      onBookingSuccess(booking);
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E0DB] bg-white p-6 shadow-2xl dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E0DB] pb-4 dark:border-[#2E2E2E]">
          <div>
            <span className="inline-block rounded-md bg-[#F3ECE0] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#111111] dark:bg-[#252525] dark:text-[#C8A96B]">
              {event.eventCode}
            </span>
            <h2
              id="booking-modal-title"
              className="font-display mt-2 text-2xl font-bold text-[#111111] dark:text-[#F7F6F2]"
            >
              {confirmedBooking ? 'Booking Confirmed!' : `Reserve Seats — ${event.name}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-xl p-1.5 text-[#858585] transition-colors hover:bg-[#FAF7F0] hover:text-[#111111] dark:hover:bg-[#252525] dark:hover:text-[#F7F6F2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary Panel */}
        <div className="mt-4 space-y-2 rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] p-4 text-sm text-[#555555] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#D1CEC7]">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#C8A96B]" />
            <span>{formatEventDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#C8A96B]" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center justify-between border-t border-[#E2E0DB] pt-2 text-xs font-medium text-[#555555] dark:border-[#2E2E2E] dark:text-[#A8A59E]">
            <span className="tabular-nums">
              Per Ticket: <strong className="text-[#111111] dark:text-[#F7F6F2]">{formatCurrency(event.ticketPrice)}</strong>
            </span>
            <span className="tabular-nums">{event.seatsAvailable} seats available</span>
          </div>
        </div>

        {confirmedBooking ? (
          <div className="mt-5 space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="font-semibold">
                  Reserved {confirmedBooking.tickets} ticket
                  {confirmedBooking.tickets > 1 ? 's' : ''} for {event.name}
                </p>
                <p className="mt-1 tabular-nums">
                  Total Paid: <strong>{formatCurrency(confirmedBooking.totalPrice)}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#E2E0DB] bg-white px-4 py-2 text-sm font-medium text-[#111111] hover:border-[#C8A96B] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]"
              >
                Back to Events
              </button>
              <Link
                to="/bookings"
                onClick={onClose}
                className="rounded-xl bg-[#111111] px-4 py-2 text-sm font-semibold text-[#F7F6F2] hover:bg-[#C8A96B] hover:text-[#111111] dark:bg-[#C8A96B] dark:text-[#111111] dark:hover:bg-[#B89758]"
              >
                View My Bookings
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="ticket-quantity"
                className="mb-2 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
              >
                Number of tickets
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => updateTickets(tickets - 1)}
                  disabled={tickets <= 1 || isSubmitting}
                  aria-label="Decrease tickets"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] text-[#111111] transition-colors hover:border-[#C8A96B] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]"
                >
                  <Minus className="h-4 w-4" />
                </button>

                <input
                  id="ticket-quantity"
                  type="number"
                  min={1}
                  max={event.seatsAvailable}
                  value={tickets}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setErrorMessage(null);
                    setTickets(Number.isNaN(parsed) ? 1 : parsed);
                  }}
                  className="w-24 rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3 py-2 text-center text-base font-bold tabular-nums text-[#111111] focus:border-[#C8A96B] focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]"
                />

                <button
                  type="button"
                  onClick={() => updateTickets(tickets + 1)}
                  disabled={tickets >= event.seatsAvailable || isSubmitting}
                  aria-label="Increase tickets"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] text-[#111111] transition-colors hover:border-[#C8A96B] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#C8A96B]/40 bg-[#F3ECE0] px-4 py-3.5 dark:border-[#C8A96B]/30 dark:bg-[#252525]">
              <span className="text-sm font-medium text-[#111111] dark:text-[#F7F6F2]">
                Total Payable
              </span>
              <span
                className="text-2xl font-bold tabular-nums text-[#111111] dark:text-[#C8A96B]"
                data-testid="booking-total"
              >
                {formatCurrency(totalPrice)}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-xl border border-[#E2E0DB] bg-white px-4 py-2.5 text-sm font-medium text-[#111111] hover:border-[#C8A96B] disabled:opacity-50 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !isQuantityValid}
                className="inline-flex items-center gap-2 rounded-xl bg-[#111111] px-5 py-2.5 text-sm font-semibold text-[#F7F6F2] shadow-xs transition-colors hover:bg-[#C8A96B] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C8A96B] dark:text-[#111111] dark:hover:bg-[#B89758]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Confirming...</span>
                  </>
                ) : (
                  <>
                    <Ticket className="h-4 w-4" />
                    <span>Confirm Booking</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
