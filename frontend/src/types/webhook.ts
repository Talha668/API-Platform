// Webhook types

export type WebhookEventType =
  | 'api_key.created'
  | 'api_key.revoked'
  | 'project.created'
  | 'webhook.test';

export interface Webhook {
  id: number;
  project: number;
  name: string;
  url: string;
  events: WebhookEventType[];
  is_active: boolean;
  deliveries_count: number;
  last_delivery: {
    id: number;
    event_type: string;
    status: 'pending' | 'success' | 'failed';
    created_at: string;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface WebhookCreate {
  name: string;
  url: string;
  events: WebhookEventType[];
  is_active?: boolean;
}

export interface WebhookDelivery {
  id: number;
  webhook: number;
  event_type: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'success' | 'failed';
  attempts: number;
  response_status_code: number | null;
  error_message: string | null;
  duration_ms: number | null;
  created_at: string;
  delivered_at: string | null;
}

export interface WebhookEventOption {
  value: WebhookEventType;
  label: string;
}
