import { Calendar, MapPin, Tag, Ticket } from 'lucide-react';
import type { Event } from '../types';
import { formatEventDateTime } from '../utils/format';
import { formatCurrency } from '../utils/formatCurrency';

interface EventCardProps {
  event: Event;
  onBook: (event: Event) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;
  const isLowStock = !isSoldOut && event.seatsAvailable <= 10;

  const buttonLabel = isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets';

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E0DB] bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#C8A96B] hover:shadow-md dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:hover:border-[#C8A96B]">
      {/* Top Card Body */}
      <div className="p-6 pb-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#F3ECE0] px-2.5 py-1 font-mono text-xs font-semibold text-[#111111] dark:bg-[#252525] dark:text-[#C8A96B]">
            <Tag className="h-3 w-3 text-[#C8A96B]" />
            {event.eventCode}
          </span>
          <span className="rounded-full border border-[#E2E0DB] bg-[#FAF7F0] px-2.5 py-0.5 text-xs font-semibold text-[#555555] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2]">
            {event.category}
          </span>
        </div>

        <h2 className="font-display text-xl font-bold tracking-tight text-[#111111] dark:text-[#F7F6F2]">
          {event.name}
        </h2>

        {event.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#555555] dark:text-[#A8A59E]">
            {event.description}
          </p>
        )}

        <dl className="mt-4 space-y-2 text-sm text-[#555555] dark:text-[#A8A59E]">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-[#C8A96B]" />
            <dd>{formatEventDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#C8A96B]" />
            <dd>{event.venue}</dd>
          </div>
        </dl>
      </div>

      {/* Perforated Ticket-Stub Divider */}
      <div className="relative flex items-center">
        <span
          aria-hidden="true"
          className="-ml-2.5 h-5 w-5 rounded-full border-r border-[#E2E0DB] bg-[#F7F6F2] dark:border-[#2E2E2E] dark:bg-[#111111]"
        />
        <div className="flex-1 border-t border-dashed border-[#E2E0DB] dark:border-[#2E2E2E]" />
        <span
          aria-hidden="true"
          className="-mr-2.5 h-5 w-5 rounded-full border-l border-[#E2E0DB] bg-[#F7F6F2] dark:border-[#2E2E2E] dark:bg-[#111111]"
        />
      </div>

      {/* Ticket-Stub Pricing & CTA Footer */}
      <div className="p-6 pt-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#858585] uppercase">
              Ticket Price
            </p>
            <p className="text-xl font-bold tabular-nums text-[#111111] dark:text-[#F7F6F2]">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[11px] font-semibold tracking-wider text-[#858585] uppercase">
              Availability
            </p>
            {isSoldOut ? (
              <span className="mt-0.5 inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                Sold Out
              </span>
            ) : isLowStock ? (
              <span className="mt-0.5 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                Only {event.seatsAvailable} left
              </span>
            ) : (
              <span className="mt-0.5 inline-flex items-center rounded-full bg-[#F3ECE0] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#111111] dark:bg-[#252525] dark:text-[#C8A96B]">
                {event.seatsAvailable} seats left
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBook(event)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111111] px-4 py-2.5 text-sm font-semibold text-[#F7F6F2] shadow-xs transition-colors hover:bg-[#C8A96B] hover:text-[#111111] disabled:cursor-not-allowed disabled:bg-[#E2E0DB] disabled:text-[#858585] dark:bg-[#C8A96B] dark:text-[#111111] dark:hover:bg-[#B89758] dark:disabled:bg-[#252525] dark:disabled:text-[#858585]"
        >
          <Ticket className="h-4 w-4" />
          <span>{buttonLabel}</span>
        </button>
      </div>
    </article>
  );
}
