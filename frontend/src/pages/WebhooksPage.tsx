import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Webhook as WebhookIcon,
  Loader2,
  AlertCircle,
  Plus,
  Trash2,
  Send,
  RefreshCw,
  CheckCircle,
  XCircle,
  ChevronDown,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { webhooksAPI } from '../api/webhooks';
import { Webhook, WebhookDelivery, WebhookEventType } from '../types/webhook';
import { formatRelativeTime } from '../lib/utils';

const ALL_EVENTS: { value: WebhookEventType; label: string }[] = [
  { value: 'api_key.created', label: 'API Key Created' },
  { value: 'api_key.revoked', label: 'API Key Revoked' },
  { value: 'project.created', label: 'Project Created' },
  { value: 'webhook.test', label: 'Webhook Test' },
];

const statusBadge = (status: string) => {
  switch (status) {
    case 'success':
      return 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300';
    case 'failed':
      return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300';
    default:
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300';
  }
};

export const WebhooksPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [events, setEvents] = useState<WebhookEventType[]>(['api_key.created']);
  const [expanded, setExpanded] = useState<number | null>(null);

  const { data: webhooks, isLoading, error } = useQuery({
    queryKey: ['webhooks', projectId],
    queryFn: () => webhooksAPI.list(projectId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      webhooksAPI.create(projectId, {
        name,
        url,
        events,
        is_active: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks', projectId] });
      setShowForm(false);
      setName('');
      setUrl('');
      setEvents(['api_key.created']);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (webhookId: number) => webhooksAPI.delete(projectId, webhookId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['webhooks', projectId] }),
  });

  const testMutation = useMutation({
    mutationFn: (webhookId: number) => webhooksAPI.test(projectId, webhookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks', projectId] });
      queryClient.invalidateQueries({ queryKey: ['webhook-deliveries'] });
    },
  });

  const rotateMutation = useMutation({
    mutationFn: (webhookId: number) => webhooksAPI.rotateSecret(projectId, webhookId),
  });

  const toggleEvent = (event: WebhookEventType) => {
    setEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Failed to load webhooks</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <WebhookIcon className="h-7 w-7 text-blue-600" />
            Webhooks
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
            Get notified when events happen in this project. Deliveries are signed with HMAC-SHA256.
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4 mr-1" />
          Add Webhook
        </Button>
      </div>

      {/* Create form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>New Webhook</CardTitle>
            <CardDescription>
              Point it at your own server URL. Requests to localhost are rejected for security.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {createMutation.isError && (
              <div className="flex items-center gap-2 p-3 rounded-md bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-sm">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                {String((createMutation.error as Error)?.message || 'Failed to create webhook')}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. My Slack relay"
                  className="w-full px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Target URL
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/hooks/apihub"
                  className="w-full px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Subscribe to events
              </label>
              <div className="flex flex-wrap gap-2">
                {ALL_EVENTS.map((event) => (
                  <button
                    key={event.value}
                    type="button"
                    onClick={() => toggleEvent(event.value)}
                    className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                      events.includes(event.value)
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    {event.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => createMutation.mutate()}
                disabled={!name || !url || events.length === 0 || createMutation.isPending}
              >
                {createMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                Create Webhook
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Webhook list */}
      {!webhooks || webhooks.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <WebhookIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">No webhooks yet</h3>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
              Add a webhook to receive real-time notifications when API keys are created or revoked.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {webhooks.map((webhook: Webhook) => (
            <Card key={webhook.id}>
              <CardContent className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium text-gray-900 dark:text-white">{webhook.name}</h3>
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                          webhook.is_active
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {webhook.is_active ? 'Active' : 'Paused'}
                      </span>
                      {webhook.last_delivery && (
                        <span
                          className={`px-2 py-0.5 text-xs font-medium rounded-full ${statusBadge(webhook.last_delivery.status)}`}
                        >
                          last: {webhook.last_delivery.status}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate mt-1">
                      {webhook.url}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {webhook.events.map((event) => (
                        <span
                          key={event}
                          className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded px-1.5 py-0.5"
                        >
                          {event}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => testMutation.mutate(webhook.id)}
                      disabled={testMutation.isPending}
                      title="Send a test delivery"
                    >
                      {testMutation.isPending && testMutation.variables === webhook.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span className="ml-1 hidden sm:inline">Test</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => rotateMutation.mutate(webhook.id)}
                      title="Rotate the signing secret"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span className="ml-1 hidden sm:inline">Secret</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setExpanded(expanded === webhook.id ? null : webhook.id)}
                      title="Show delivery log"
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${expanded === webhook.id ? 'rotate-180' : ''}`}
                      />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteMutation.mutate(webhook.id)}
                      className="text-red-600 hover:text-red-700"
                      title="Delete webhook"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {rotateMutation.data?.secret && rotateMutation.variables === webhook.id && (
                  <div className="mt-3 p-3 rounded-md bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                    <p className="text-xs font-medium text-amber-800 dark:text-amber-300 mb-1">
                      New signing secret (shown once — copy it now):
                    </p>
                    <code className="text-xs text-amber-900 dark:text-amber-200 break-all">
                      {rotateMutation.data.secret}
                    </code>
                  </div>
                )}

                {/* Delivery log */}
                {expanded === webhook.id && (
                  <DeliveryLog projectId={projectId} webhookId={webhook.id} />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

const DeliveryLog: React.FC<{ projectId: number; webhookId: number }> = ({
  projectId,
  webhookId,
}) => {
  const { data: deliveries, isLoading } = useQuery({
    queryKey: ['webhook-deliveries', projectId, webhookId],
    queryFn: () => webhooksAPI.getDeliveries(projectId, webhookId),
  });

  if (isLoading) {
    return <Loader2 className="h-5 w-5 animate-spin text-blue-600 mt-4" />;
  }

  return (
    <div className="mt-4 border-t border-gray-100 dark:border-gray-800 pt-4">
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Recent deliveries
      </p>
      {!deliveries || deliveries.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No deliveries yet.</p>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {(deliveries as WebhookDelivery[]).map((delivery) => (
            <div
              key={delivery.id}
              className="flex items-center justify-between gap-2 text-sm p-2 rounded-md bg-gray-50 dark:bg-gray-800/60"
            >
              <div className="flex items-center gap-2 min-w-0">
                {delivery.status === 'success' ? (
                  <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                )}
                <span className="text-gray-700 dark:text-gray-300 whitespace-nowrap">
                  {delivery.event_type}
                </span>
                <span className="text-xs text-gray-400">
                  {delivery.attempts} attempt{delivery.attempts === 1 ? '' : 's'}
                  {delivery.response_status_code ? ` · HTTP ${delivery.response_status_code}` : ''}
                  {delivery.duration_ms !== null ? ` · ${delivery.duration_ms}ms` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {delivery.error_message && (
                  <span
                    className="text-xs text-red-500 truncate max-w-[10rem] sm:max-w-[16rem]"
                    title={delivery.error_message}
                  >
                    {delivery.error_message}
                  </span>
                )}
                <span className="text-xs text-gray-400 whitespace-nowrap">
                  {formatRelativeTime(delivery.created_at)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
