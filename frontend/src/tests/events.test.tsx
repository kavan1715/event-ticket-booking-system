import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EventCard } from '../components/EventCard';
import { AuthProvider } from '../context/AuthContext';
import { EventsDashboardPage } from '../pages/EventsDashboardPage';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../services/api';
import { bookingsService } from '../services/bookings.service';
import { eventsService } from '../services/events.service';
import type { Event } from '../types';

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-1',
    eventCode: 'EVT-CONC-001',
    name: 'Neon Echoes Live',
    description: 'Live synth-pop concert',
    venue: 'Starlight Arena',
    category: 'Concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 49.99,
    seatsAvailable: 10,
    ...overrides,
  };
}

function renderDashboard() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <EventsDashboardPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Events Dashboard, Search Filter & Booking Modal', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(TOKEN_STORAGE_KEY, 'user-jwt');
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({ id: 'u1', name: 'Sample User', email: 'user@eventhub.com', role: 'USER' }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('EventCard rules', () => {
    it('renders active upcoming event with enabled Book Tickets button and INR currency', () => {
      const onBook = vi.fn();
      render(<EventCard event={makeEvent({ ticketPrice: 1499, seatsAvailable: 25 })} onBook={onBook} />);

      expect(screen.getByText('EVT-CONC-001')).toBeInTheDocument();
      expect(screen.getByText('Neon Echoes Live')).toBeInTheDocument();
      expect(screen.getByText('₹1,499.00')).toBeInTheDocument();
      expect(screen.getByText('25 seats left')).toBeInTheDocument();

      const bookBtn = screen.getByRole('button', { name: /^book tickets$/i });
      expect(bookBtn).toBeEnabled();
    });

    it('disables booking button as Sold Out when seatsAvailable is 0', () => {
      render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />);

      const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
      expect(soldOutBtn).toBeDisabled();
    });

    it('disables booking button as Event Started when event date is in the past', () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      render(<EventCard event={makeEvent({ dateTime: pastDate })} onBook={vi.fn()} />);

      const startedBtn = screen.getByRole('button', { name: /event started/i });
      expect(startedBtn).toBeDisabled();
    });
  });

  describe('BookingModal & Live Dashboard Seat Update', () => {
    it('calculates total price dynamically, submits booking, and updates seatsAvailable immediately', async () => {
      const user = userEvent.setup();
      const event = makeEvent({ id: 'evt-book-1', ticketPrice: 49.99, seatsAvailable: 10 });

      vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue([event]);
      const bookSpy = vi.spyOn(bookingsService, 'bookEvent').mockResolvedValue({
        id: 'bk-1',
        userId: 'u1',
        eventId: event.id,
        tickets: 3,
        totalPrice: 149.97,
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        event,
      });

      renderDashboard();

      expect(await screen.findByText('Neon Echoes Live')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /^book tickets$/i }));

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByTestId('booking-total')).toHaveTextContent('₹49.99');

      const increaseBtn = screen.getByRole('button', { name: /increase tickets/i });
      await user.click(increaseBtn);
      await user.click(increaseBtn);

      expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(3);
      expect(screen.getByTestId('booking-total')).toHaveTextContent('₹149.97');

      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      await waitFor(() => {
        expect(bookSpy).toHaveBeenCalledWith('evt-book-1', 3);
      });

      expect(await screen.findByText(/booking confirmed!/i)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /back to events/i }));

      expect(screen.getByText('Only 7 left')).toBeInTheDocument();
    });
  });

  describe('EventSearchFilter', () => {
    it('triggers filtered search queries and restores upcoming list on Reset Filters', async () => {
      const user = userEvent.setup();
      const initialEvents = [
        makeEvent({ id: 'e1', name: 'Neon Echoes Live' }),
        makeEvent({ id: 'e2', eventCode: 'EVT-JAZZ-002', name: 'Midnight Jazz Night', venue: 'Blue Hall' }),
      ];

      const upcomingSpy = vi
        .spyOn(eventsService, 'getUpcomingEvents')
        .mockResolvedValue(initialEvents);
      const searchSpy = vi
        .spyOn(eventsService, 'searchEvents')
        .mockResolvedValue([initialEvents[1]]);

      renderDashboard();

      expect(await screen.findByText('Neon Echoes Live')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/event name/i), 'Jazz');
      await user.selectOptions(screen.getByLabelText(/category/i), 'Concert');
      await user.type(screen.getByLabelText(/min ₹/i), '40');
      await user.type(screen.getByLabelText(/max ₹/i), '100');
      await user.click(screen.getByRole('button', { name: /^search$/i }));

      await waitFor(() => {
        expect(searchSpy).toHaveBeenCalledWith({
          name: 'Jazz',
          venue: undefined,
          category: 'Concert',
          startDate: undefined,
          endDate: undefined,
          minPrice: 40,
          maxPrice: 100,
        });
      });

      expect(screen.queryByText('Neon Echoes Live')).not.toBeInTheDocument();
      expect(screen.getByText('Midnight Jazz Night')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /reset filters/i }));

      await waitFor(() => {
        expect(upcomingSpy).toHaveBeenCalledTimes(2);
      });
      expect(await screen.findByText('Neon Echoes Live')).toBeInTheDocument();
    });
  });
});
