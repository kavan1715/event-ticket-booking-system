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
import { formatCurrency, formatEventDateTime } from '../utils/format';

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
              {event.eventCode}
            </span>
            <h2 id="booking-modal-title" className="mt-1.5 text-xl font-bold text-slate-900">
              {confirmedBooking ? 'Booking Confirmed!' : `Book Tickets — ${event.name}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-600" />
            <span>{formatEventDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-indigo-600" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center justify-between pt-1 text-xs font-medium text-slate-500">
            <span>Unit Price: {formatCurrency(event.ticketPrice)}</span>
            <span>{event.seatsAvailable} seats available</span>
          </div>
        </div>

        {confirmedBooking ? (
          <div className="mt-5 space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">
                  Reserved {confirmedBooking.tickets} ticket
                  {confirmedBooking.tickets > 1 ? 's' : ''} for {event.name}
                </p>
                <p className="mt-1 text-emerald-700">
                  Total Paid: <strong>{formatCurrency(confirmedBooking.totalPrice)}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Back to Events
              </button>
              <Link
                to="/bookings"
                onClick={onClose}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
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
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="ticket-quantity"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Number of tickets
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => updateTickets(tickets - 1)}
                  disabled={tickets <= 1 || isSubmitting}
                  aria-label="Decrease tickets"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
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
                  className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-center text-base font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />

                <button
                  type="button"
                  onClick={() => updateTickets(tickets + 1)}
                  disabled={tickets >= event.seatsAvailable || isSubmitting}
                  aria-label="Increase tickets"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
              <span className="text-sm font-medium text-slate-700">Total Price</span>
              <span className="text-xl font-bold text-indigo-700" data-testid="booking-total">
                {formatCurrency(totalPrice)}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !isQuantityValid}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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
