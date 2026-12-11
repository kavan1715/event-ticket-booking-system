import { AlertCircle, Loader2, PlusCircle, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractApiErrorMessage } from '../services/api';
import { eventsService } from '../services/events.service';
import type { Event } from '../types';

interface AddSeatsModalProps {
  event: Event;
  onClose: () => void;
  onSuccess: (updatedEvent: Event) => void;
}

export function AddSeatsModal({ event, onClose, onSuccess }: AddSeatsModalProps) {
  const [seatsToAdd, setSeatsToAdd] = useState('50');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsedSeats = Number(seatsToAdd);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setErrorMessage('Please enter a whole number of at least 1 seat.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await eventsService.addSeats(event.id, parsedSeats);
      onSuccess(updated);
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
      aria-labelledby="add-seats-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <span className="font-mono text-xs font-semibold text-indigo-700">
              {event.eventCode}
            </span>
            <h2 id="add-seats-modal-title" className="mt-1 text-lg font-bold text-slate-900">
              Add Seats — {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add seats modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <p className="text-sm text-slate-600">
            Current seats available: <strong className="text-slate-900">{event.seatsAvailable}</strong>
          </p>

          <div>
            <label
              htmlFor="seats-to-add"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Seats to add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              value={seatsToAdd}
              onChange={(e) => setSeatsToAdd(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4" />
                  <span>Confirm Add Seats</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
