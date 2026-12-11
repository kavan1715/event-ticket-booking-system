import { Calendar, MapPin, Tag, Ticket } from 'lucide-react';
import type { Event } from '../types';
import { formatCurrency, formatEventDateTime } from '../utils/format';

interface EventCardProps {
  event: Event;
  onBook: (event: Event) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  concert: 'bg-purple-100 text-purple-800',
  conference: 'bg-sky-100 text-sky-800',
  sports: 'bg-emerald-100 text-emerald-800',
  theatre: 'bg-amber-100 text-amber-800',
};

export function EventCard({ event, onBook }: EventCardProps) {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;
  const isLowStock = !isSoldOut && event.seatsAvailable <= 10;

  const categoryStyle =
    CATEGORY_COLORS[event.category.toLowerCase()] ?? 'bg-slate-100 text-slate-700';

  const buttonLabel = isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
            <Tag className="h-3 w-3" />
            {event.eventCode}
          </span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${categoryStyle}`}>
            {event.category}
          </span>
        </div>

        <h2 className="text-lg font-bold tracking-tight text-slate-900">{event.name}</h2>

        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{event.description}</p>
        )}

        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-600" />
            <dd>{formatEventDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-600" />
            <dd>{event.venue}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Ticket Price</p>
            <p className="text-xl font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs font-medium text-slate-500">Availability</p>
            {isSoldOut ? (
              <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                Sold Out
              </span>
            ) : isLowStock ? (
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                Only {event.seatsAvailable} left
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                {event.seatsAvailable} seats left
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBook(event)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          <Ticket className="h-4 w-4" />
          <span>{buttonLabel}</span>
        </button>
      </div>
    </article>
  );
}
