import type {
  ApiSuccess,
  CreateEventPayload,
  Event,
  SearchEventsParams,
  UpdateEventPayload,
} from '../types';
import { apiClient } from './api';

export const eventsService = {
  async getUpcomingEvents(): Promise<Event[]> {
    const response = await apiClient.get<ApiSuccess<{ events: Event[] }>>('/events');
    return response.data.data.events;
  },

  async searchEvents(params: SearchEventsParams): Promise<Event[]> {
    const cleanedParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== ''),
    );

    const response = await apiClient.get<ApiSuccess<{ events: Event[] }>>('/events/search', {
      params: cleanedParams,
    });
    return response.data.data.events;
  },

  async createEvent(payload: CreateEventPayload): Promise<Event> {
    const response = await apiClient.post<ApiSuccess<{ event: Event }>>('/events', payload);
    return response.data.data.event;
  },

  async updateEvent(eventId: string, payload: UpdateEventPayload): Promise<Event> {
    const response = await apiClient.put<ApiSuccess<{ event: Event }>>(
      `/events/${eventId}`,
      payload,
    );
    return response.data.data.event;
  },

  async deleteEvent(eventId: string): Promise<void> {
    await apiClient.delete(`/events/${eventId}`);
  },

  async addSeats(eventId: string, seats: number): Promise<Event> {
    const response = await apiClient.post<ApiSuccess<{ event: Event }>>(
      `/events/${eventId}/add-seats`,
      { seats },
    );
    return response.data.data.event;
  },
};
