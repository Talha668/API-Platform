import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Boxes, Loader2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { adminAPI } from '../../api/admin';
import { AdminAPIDefinition } from '../../types/admin';

const PAGE_SIZE = 12;

const methodColor = (method: string) => {
  switch (method) {
    case 'GET':
      return 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300';
    case 'POST':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300';
    case 'PUT':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300';
    case 'DELETE':
      return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
  }
};

export const AdminAPIsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-apis', page],
    queryFn: () => adminAPI.listAPIs({ page, page_size: PAGE_SIZE }),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: Partial<Pick<AdminAPIDefinition, 'is_active' | 'default_rate_limit'>>;
    }) => adminAPI.updateAPI(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-apis'] }),
  });

  const apis = data?.results ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Failed to load API catalog</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Boxes className="h-7 w-7 text-purple-600" />
          API Catalog
        </h1>
        <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
          All {data?.count ?? 0} API definitions — toggle availability and tune default rate limits
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {apis.map((api) => (
          <Card key={api.id} className={api.is_active ? '' : 'opacity-60'}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-medium text-gray-900 dark:text-white truncate">
                    {api.name}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {api.category_name || 'Uncategorized'}
                  </p>
                </div>
                <button
                  onClick={() =>
                    updateMutation.mutate({ id: api.id, data: { is_active: !api.is_active } })
                  }
                  className={`px-2 py-1 text-xs font-medium rounded-full flex-shrink-0 ${
                    api.is_active
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                      : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                  }`}
                >
                  {api.is_active ? 'Active' : 'Disabled'}
                </button>
              </div>

              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2 min-h-[2.5rem]">
                {api.description || 'No description'}
              </p>

              <div className="flex items-center gap-2 mt-3">
                <span
                  className={`text-xs font-mono font-medium rounded px-1.5 py-0.5 ${methodColor(api.method)}`}
                >
                  {api.method}
                </span>
                <code className="text-xs text-gray-600 dark:text-gray-400 truncate">{api.path}</code>
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
                <label className="text-xs text-gray-500 dark:text-gray-400">
                  Rate limit / hr
                  <input
                    type="number"
                    min={1}
                    value={api.default_rate_limit}
                    onChange={(e) =>
                      updateMutation.mutate({
                        id: api.id,
                        data: { default_rate_limit: Number(e.target.value) },
                      })
                    }
                    className="ml-2 w-20 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white"
                    aria-label={`Rate limit for ${api.name}`}
                  />
                </label>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {api.enabled_for_projects} project{api.enabled_for_projects === 1 ? '' : 's'}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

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
