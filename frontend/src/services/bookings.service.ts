import type { ApiSuccess, Booking } from '../types';
import { apiClient } from './api';

export const bookingsService = {
  async bookEvent(eventId: string, tickets: number): Promise<Booking> {
    const response = await apiClient.post<ApiSuccess<{ booking: Booking }>>(
      `/events/${eventId}/book`,
      { tickets },
    );
    return response.data.data.booking;
  },

  async getMyBookings(): Promise<Booking[]> {
    const response = await apiClient.get<ApiSuccess<{ bookings: Booking[] }>>('/bookings/me');
    return response.data.data.bookings;
  },

  async cancelBooking(bookingId: string): Promise<Booking> {
    const response = await apiClient.post<ApiSuccess<{ booking: Booking }>>(
      `/bookings/${bookingId}/cancel`,
    );
    return response.data.data.booking;
  },
};
