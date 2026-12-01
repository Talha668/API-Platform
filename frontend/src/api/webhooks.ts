import { apiClient } from './client';
import { Webhook, WebhookCreate, WebhookDelivery, WebhookEventOption } from '../types/webhook';

export const webhooksAPI = {
  list: async (projectId: number): Promise<Webhook[]> => {
    const response = await apiClient.get<Webhook[]>(
      `/api/webhooks/projects/${projectId}/webhooks/`
    );
    return response.data;
  },

  create: async (projectId: number, data: WebhookCreate): Promise<Webhook> => {
    const response = await apiClient.post<Webhook>(
      `/api/webhooks/projects/${projectId}/webhooks/`,
      data
    );
    return response.data;
  },

  update: async (
    projectId: number,
    id: number,
    data: Partial<WebhookCreate>
  ): Promise<Webhook> => {
    const response = await apiClient.patch<Webhook>(
      `/api/webhooks/projects/${projectId}/webhooks/${id}/`,
      data
    );
    return response.data;
  },

  delete: async (projectId: number, id: number): Promise<void> => {
    await apiClient.delete(`/api/webhooks/projects/${projectId}/webhooks/${id}/`);
  },

  getDeliveries: async (projectId: number, id: number): Promise<WebhookDelivery[]> => {
    const response = await apiClient.get<WebhookDelivery[]>(
      `/api/webhooks/projects/${projectId}/webhooks/${id}/deliveries/`
    );
    return response.data;
  },

  test: async (projectId: number, id: number): Promise<WebhookDelivery> => {
    const response = await apiClient.post<WebhookDelivery>(
      `/api/webhooks/projects/${projectId}/webhooks/${id}/test/`
    );
    return response.data;
  },

  rotateSecret: async (projectId: number, id: number): Promise<{ secret: string }> => {
    const response = await apiClient.post<{ secret: string }>(
      `/api/webhooks/projects/${projectId}/webhooks/${id}/rotate-secret/`
    );
    return response.data;
  },

  getEvents: async (): Promise<WebhookEventOption[]> => {
    const response = await apiClient.get<{ events: WebhookEventOption[] }>(
      '/api/webhooks/webhooks/events/'
    );
    return response.data.events;
  },
};
