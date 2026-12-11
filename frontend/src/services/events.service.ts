import type { ApiSuccess, Event, SearchEventsParams } from '../types';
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
};
