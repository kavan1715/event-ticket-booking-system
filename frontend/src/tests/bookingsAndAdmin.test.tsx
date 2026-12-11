import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../services/api';
import { bookingsService } from '../services/bookings.service';
import { eventsService } from '../services/events.service';
import type { Booking, Event } from '../types';

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-1',
    eventCode: 'EVT-CONC-101',
    name: 'Neon Echoes Live',
    description: 'Live concert',
    venue: 'Starlight Arena',
    category: 'Concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 50,
    seatsAvailable: 100,
    ...overrides,
  };
}

function makeBooking(overrides: Partial<Booking> = {}): Booking {
  const event = overrides.event ?? makeEvent();
  return {
    id: 'bk-1',
    userId: 'u1',
    eventId: event.id,
    tickets: 2,
    totalPrice: 100,
    status: 'CONFIRMED',
    bookedAt: new Date().toISOString(),
    event,
    ...overrides,
  };
}

describe('MyBookingsPage & AdminDashboardPage', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-token');
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({ id: 'u1', name: 'Test User', email: 'test@example.com', role: 'USER' }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('MyBookingsPage', () => {
    it('shows Cancel Booking only for CONFIRMED future bookings and hides it for cancelled or past bookings', async () => {
      const futureConfirmed = makeBooking({
        id: 'bk-future-confirmed',
        status: 'CONFIRMED',
        event: makeEvent({ id: 'e1', eventCode: 'EVT-FUT-1', name: 'Future Confirmed Show' }),
      });
      const alreadyCancelled = makeBooking({
        id: 'bk-cancelled',
        status: 'CANCELLED',
        event: makeEvent({ id: 'e2', eventCode: 'EVT-CAN-2', name: 'Cancelled Show' }),
      });
      const pastConfirmed = makeBooking({
        id: 'bk-past',
        status: 'CONFIRMED',
        event: makeEvent({
          id: 'e3',
          eventCode: 'EVT-PAST-3',
          name: 'Past Show',
          dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        }),
      });

      vi.spyOn(bookingsService, 'getMyBookings').mockResolvedValue([
        futureConfirmed,
        alreadyCancelled,
        pastConfirmed,
      ]);

      render(
        <MemoryRouter>
          <AuthProvider>
            <MyBookingsPage />
          </AuthProvider>
        </MemoryRouter>,
      );

      expect(await screen.findByText('Future Confirmed Show')).toBeInTheDocument();
      expect(screen.getByText('Cancelled Show')).toBeInTheDocument();
      expect(screen.getByText('Past Show')).toBeInTheDocument();
      expect(screen.getAllByText('₹100.00').length).toBeGreaterThanOrEqual(1);

      // Only 1 Cancel Booking button should be rendered (for futureConfirmed)
      const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
      expect(cancelButtons).toHaveLength(1);
    });

    it('cancels a confirmed booking after confirmation and updates status to CANCELLED', async () => {
      const user = userEvent.setup();
      const booking = makeBooking({ id: 'bk-1', status: 'CONFIRMED' });

      vi.spyOn(bookingsService, 'getMyBookings').mockResolvedValue([booking]);
      const cancelSpy = vi.spyOn(bookingsService, 'cancelBooking').mockResolvedValue({
        ...booking,
        status: 'CANCELLED',
      });

      render(
        <MemoryRouter>
          <AuthProvider>
            <MyBookingsPage />
          </AuthProvider>
        </MemoryRouter>,
      );

      const cancelBtn = await screen.findByRole('button', { name: /cancel booking/i });
      await user.click(cancelBtn);
      await user.click(screen.getByRole('button', { name: /confirm cancel/i }));

      await waitFor(() => {
        expect(cancelSpy).toHaveBeenCalledWith('bk-1');
      });

      expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    });
  });

  describe('AdminDashboardPage', () => {
    it('allows creating a new event and adding seats to an existing event', async () => {
      const user = userEvent.setup();
      localStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify({ id: 'a1', name: 'Admin', email: 'admin@eventhub.com', role: 'ADMIN' }),
      );

      const createdEvent = makeEvent({
        id: 'evt-created',
        eventCode: 'EVT-NEW-999',
        name: 'Craftsmanship Keynote',
        venue: 'TechBay Hall',
        category: 'Conference',
        ticketPrice: 120,
        seatsAvailable: 80,
      });

      vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue([]);
      const createSpy = vi.spyOn(eventsService, 'createEvent').mockResolvedValue(createdEvent);
      const addSeatsSpy = vi.spyOn(eventsService, 'addSeats').mockResolvedValue({
        ...createdEvent,
        seatsAvailable: 130,
      });

      render(
        <MemoryRouter>
          <AuthProvider>
            <AdminDashboardPage />
          </AuthProvider>
        </MemoryRouter>,
      );

      expect(await screen.findByRole('heading', { name: /admin panel/i })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /create event/i }));
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/event code/i), 'EVT-NEW-999');
      await user.selectOptions(screen.getByLabelText(/category/i), 'Conference');
      await user.type(screen.getByLabelText(/event name/i), 'Craftsmanship Keynote');
      await user.type(screen.getByLabelText(/venue/i), 'TechBay Hall');
      await user.type(screen.getByLabelText(/date & time/i), '2026-12-25T18:30');
      await user.type(screen.getByLabelText(/ticket price/i), '120');
      await user.type(screen.getByLabelText(/seats available/i), '80');

      const submitCreateBtn = screen.getAllByRole('button', { name: /create event/i })[1];
      await user.click(submitCreateBtn);

      await waitFor(() => {
        expect(createSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            eventCode: 'EVT-NEW-999',
            name: 'Craftsmanship Keynote',
            venue: 'TechBay Hall',
            category: 'Conference',
            ticketPrice: 120,
            seatsAvailable: 80,
          }),
        );
      });

      expect(await screen.findByText('Craftsmanship Keynote')).toBeInTheDocument();
      expect(screen.getByText('₹120.00')).toBeInTheDocument();
      expect(screen.getAllByText('80').length).toBeGreaterThanOrEqual(1);

      // Now add 50 seats
      await user.click(screen.getByRole('button', { name: /add seats/i }));
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      const seatsInput = screen.getByLabelText(/seats to add/i);
      await user.clear(seatsInput);
      await user.type(seatsInput, '50');
      await user.click(screen.getByRole('button', { name: /confirm add seats/i }));

      await waitFor(() => {
        expect(addSeatsSpy).toHaveBeenCalledWith('evt-created', 50);
      });

      expect((await screen.findAllByText('130')).length).toBeGreaterThanOrEqual(1);
    });
  });
});
