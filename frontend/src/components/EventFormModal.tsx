import { AlertCircle, Loader2, Save, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractApiErrorMessage } from '../services/api';
import { eventsService } from '../services/events.service';
import type { CreateEventPayload, Event } from '../types';

const CATEGORIES = ['Concert', 'Conference', 'Sports', 'Theatre'] as const;

interface EventFormModalProps {
  eventToEdit: Event | null;
  onClose: () => void;
  onSuccess: (savedEvent: Event, mode: 'create' | 'edit') => void;
}

function toDateTimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function EventFormModal({ eventToEdit, onClose, onSuccess }: EventFormModalProps) {
  const isEditMode = Boolean(eventToEdit);

  const [eventCode, setEventCode] = useState(eventToEdit?.eventCode ?? '');
  const [name, setName] = useState(eventToEdit?.name ?? '');
  const [description, setDescription] = useState(eventToEdit?.description ?? '');
  const [venue, setVenue] = useState(eventToEdit?.venue ?? '');
  const [category, setCategory] = useState(eventToEdit?.category ?? 'Concert');
  const [dateTime, setDateTime] = useState(
    eventToEdit ? toDateTimeLocalValue(eventToEdit.dateTime) : '',
  );
  const [ticketPrice, setTicketPrice] = useState(
    eventToEdit ? String(eventToEdit.ticketPrice) : '',
  );
  const [seatsAvailable, setSeatsAvailable] = useState(
    eventToEdit ? String(eventToEdit.seatsAvailable) : '',
  );

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!eventCode.trim() || !name.trim() || !venue.trim() || !category.trim() || !dateTime) {
      setErrorMessage('Please fill in all required event fields.');
      return;
    }

    const parsedDate = new Date(dateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      setErrorMessage('Please enter a valid date and time.');
      return;
    }

    const parsedPrice = Number(ticketPrice);
    const parsedSeats = Number(seatsAvailable);

    if (ticketPrice === '' || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setErrorMessage('Ticket price must be 0 or greater.');
      return;
    }

    if (seatsAvailable === '' || !Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setErrorMessage('Available seats must be a non-negative whole number.');
      return;
    }

    const payload: CreateEventPayload = {
      eventCode: eventCode.trim(),
      name: name.trim(),
      description: description.trim() || undefined,
      venue: venue.trim(),
      category: category.trim(),
      dateTime: parsedDate.toISOString(),
      ticketPrice: parsedPrice,
      seatsAvailable: parsedSeats,
    };

    setIsSubmitting(true);
    try {
      if (isEditMode && eventToEdit) {
        const updated = await eventsService.updateEvent(eventToEdit.id, payload);
        onSuccess(updated, 'edit');
      } else {
        const created = await eventsService.createEvent(payload);
        onSuccess(created, 'create');
      }
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3 py-2 text-sm text-[#111111] placeholder:text-[#858585] focus:border-[#C8A96B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:focus:bg-[#252525]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E0DB] bg-white p-6 shadow-2xl dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
        <div className="flex items-center justify-between border-b border-[#E2E0DB] pb-4 dark:border-[#2E2E2E]">
          <h2
            id="event-form-modal-title"
            className="font-display text-2xl font-bold text-[#111111] dark:text-[#F7F6F2]"
          >
            {isEditMode ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
            className="rounded-xl p-1.5 text-[#858585] hover:bg-[#FAF7F0] hover:text-[#111111] dark:hover:bg-[#252525] dark:hover:text-[#F7F6F2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-code"
                className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
              >
                Event Code
              </label>
              <input
                id="event-code"
                type="text"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="EVT-CONC-101"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="event-category"
                className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
              >
                Category
              </label>
              <select
                id="event-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="event-name"
              className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
            >
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Summer Music Festival"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="event-description"
              className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
            >
              Description (optional)
            </label>
            <textarea
              id="event-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of the event..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-venue"
                className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
              >
                Venue
              </label>
              <input
                id="event-venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Starlight Arena, Mumbai"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="event-datetime"
                className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
              >
                Date &amp; Time
              </label>
              <input
                id="event-datetime"
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-price"
                className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
              >
                Ticket Price (₹)
              </label>
              <input
                id="event-price"
                type="number"
                min={0}
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                placeholder="1499.00"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="event-seats"
                className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
              >
                Seats Available
              </label>
              <input
                id="event-seats"
                type="number"
                min={0}
                step={1}
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                placeholder="100"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E2E0DB] pt-4 dark:border-[#2E2E2E]">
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
              className="inline-flex items-center gap-2 rounded-xl bg-[#111111] px-5 py-2 text-sm font-semibold text-[#F7F6F2] shadow-xs hover:bg-[#C8A96B] hover:text-[#111111] disabled:opacity-60 dark:bg-[#C8A96B] dark:text-[#111111] dark:hover:bg-[#B89758]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>{isEditMode ? 'Save Changes' : 'Create Event'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
