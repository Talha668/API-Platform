import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScrollText, Loader2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { adminAPI, ListParams } from '../../api/admin';
import { formatRelativeTime } from '../../lib/utils';

const PAGE_SIZE = 15;

const statusColor = (code: number) => {
  if (code >= 500) return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300';
  if (code >= 400) return 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300';
  if (code >= 300) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300';
  return 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300';
};

export const AdminLogsPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Pick<ListParams, 'status_code' | 'method' | 'owner' | 'is_error'>>({});

  const params: ListParams = { page, page_size: PAGE_SIZE, ...filters };
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-logs', params],
    queryFn: () => adminAPI.listLogs(params),
    refetchInterval: 15000,
  });

  const logs = data?.results ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE));

  const setFilter = (patch: Partial<typeof filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <ScrollText className="h-7 w-7 text-purple-600" />
            All Request Logs
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
            {data?.count ?? 0} log entries across all projects (auto-refreshes)
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <select
            value={filters.method ?? ''}
            onChange={(e) => setFilter({ method: e.target.value || undefined })}
            className="px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white"
            aria-label="Filter by method"
          >
            <option value="">All methods</option>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="DELETE">DELETE</option>
          </select>
          <select
            value={filters.is_error ?? ''}
            onChange={(e) =>
              setFilter({ is_error: e.target.value === '' ? undefined : e.target.value })
            }
            className="px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white"
            aria-label="Filter by outcome"
          >
            <option value="">All outcomes</option>
            <option value="false">Success only</option>
            <option value="true">Errors only</option>
          </select>
          <input
            type="text"
            placeholder="Owner email…"
            value={filters.owner ?? ''}
            onChange={(e) => setFilter({ owner: e.target.value || undefined })}
            className="px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white w-40"
            aria-label="Filter by owner email"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : error ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Failed to load logs</p>
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Time</th>
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Project</th>
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Owner</th>
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Endpoint</th>
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    >
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {formatRelativeTime(log.created_at)}
                      </td>
                      <td className="px-4 py-3 text-gray-900 dark:text-white whitespace-nowrap">
                        {log.project_name || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {log.owner_email || '—'}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <span className="text-xs font-mono bg-gray-100 dark:bg-gray-700 rounded px-1.5 py-0.5 mr-1 text-gray-800 dark:text-gray-200">
                          {log.method}
                        </span>
                        <span className="text-gray-700 dark:text-gray-300 truncate">{log.path}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${statusColor(log.status_code)}`}>
                          {log.status_code}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {log.response_time}ms
                      </td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                        No logs match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Page {page} of {totalPages}
        </p>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
};
