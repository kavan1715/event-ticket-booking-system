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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E0DB] bg-white p-6 shadow-2xl dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
        <div className="flex items-center justify-between border-b border-[#E2E0DB] pb-4 dark:border-[#2E2E2E]">
          <div>
            <span className="inline-block rounded-md bg-[#F3ECE0] px-2 py-0.5 font-mono text-xs font-semibold text-[#111111] dark:bg-[#252525] dark:text-[#C8A96B]">
              {event.eventCode}
            </span>
            <h2
              id="add-seats-modal-title"
              className="font-display mt-1.5 text-xl font-bold text-[#111111] dark:text-[#F7F6F2]"
            >
              Add Seats — {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add seats modal"
            className="rounded-xl p-1.5 text-[#858585] hover:bg-[#FAF7F0] hover:text-[#111111] dark:hover:bg-[#252525] dark:hover:text-[#F7F6F2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <p className="rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-4 py-2.5 text-sm text-[#555555] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#A8A59E]">
            Current seats available:{' '}
            <strong className="tabular-nums text-[#111111] dark:text-[#C8A96B]">
              {event.seatsAvailable}
            </strong>
          </p>

          <div>
            <label
              htmlFor="seats-to-add"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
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
              className="w-full rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3.5 py-2.5 text-sm font-semibold tabular-nums text-[#111111] focus:border-[#C8A96B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-[#E2E0DB] bg-white px-4 py-2 text-sm font-medium text-[#111111] hover:border-[#C8A96B] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#111111] px-4 py-2 text-sm font-semibold text-[#F7F6F2] hover:bg-[#C8A96B] hover:text-[#111111] disabled:opacity-60 dark:bg-[#C8A96B] dark:text-[#111111] dark:hover:bg-[#B89758]"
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
