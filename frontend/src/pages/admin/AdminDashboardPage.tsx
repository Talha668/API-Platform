import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Users,
  FolderKanban,
  Key,
  Database,
  ShieldCheck,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  AlertCircle,
  ChevronRight,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { adminAPI } from '../../api/admin';
import { formatNumber } from '../../lib/utils';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: adminAPI.getStats,
    refetchInterval: 30000, // refresh every 30s
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Failed to load admin stats</p>
        </div>
      </div>
    );
  }

  const cards = [
    {
      title: 'Total Users',
      value: formatNumber(stats.total_users),
      sub: `${stats.active_users} active`,
      icon: Users,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-100 dark:bg-blue-900/20',
      href: '/admin/users',
    },
    {
      title: 'Projects',
      value: formatNumber(stats.total_projects),
      sub: `${stats.active_projects} active`,
      icon: FolderKanban,
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-100 dark:bg-green-900/20',
      href: '/admin/projects',
    },
    {
      title: 'API Keys',
      value: formatNumber(stats.total_api_keys),
      sub: `${stats.active_api_keys} active`,
      icon: Key,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-100 dark:bg-amber-900/20',
      href: '/admin/projects',
    },
    {
      title: 'Total Requests',
      value: formatNumber(stats.total_requests),
      sub: `${formatNumber(stats.requests_today)} today`,
      icon: Activity,
      color: 'text-purple-600 dark:text-purple-400',
      bg: 'bg-purple-100 dark:bg-purple-900/20',
      href: '/admin/logs',
    },
  ];

  const health = [
    {
      title: 'Error Rate',
      value: `${stats.error_rate.toFixed(1)}%`,
      icon: stats.error_rate > 20 ? XCircle : CheckCircle,
      color: stats.error_rate > 20 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400',
      bg: stats.error_rate > 20 ? 'bg-red-100 dark:bg-red-900/20' : 'bg-green-100 dark:bg-green-900/20',
    },
    {
      title: 'Avg Response Time',
      value: `${stats.avg_response_time.toFixed(0)}ms`,
      icon: Clock,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-100 dark:bg-indigo-900/20',
    },
    {
      title: 'API Catalog',
      value: `${stats.active_apis}/${stats.total_apis} active`,
      icon: Database,
      color: 'text-cyan-600 dark:text-cyan-400',
      bg: 'bg-cyan-100 dark:bg-cyan-900/20',
    },
    {
      title: 'Requests Today',
      value: formatNumber(stats.requests_today),
      icon: Activity,
      color: 'text-pink-600 dark:text-pink-400',
      bg: 'bg-pink-100 dark:bg-pink-900/20',
    },
  ];

  const tierEntries = Object.entries(stats.tier_distribution);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
          <ShieldCheck className="h-7 w-7 text-purple-600 dark:text-purple-400" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            Admin Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
            Platform-wide statistics and management
          </p>
        </div>
      </div>

      {/* Main stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card
              key={card.title}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(card.href)}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      {card.title}
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
                      {card.value}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{card.sub}</p>
                  </div>
                  <div className={`p-3 rounded-lg ${card.bg}`}>
                    <Icon className={`h-6 w-6 ${card.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Health + tiers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Platform Health</CardTitle>
            <CardDescription>Live request metrics across all projects</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {health.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex flex-col items-center text-center p-4 rounded-lg border border-gray-200 dark:border-gray-700"
                  >
                    <div className={`p-2 rounded-lg ${item.bg} mb-2`}>
                      <Icon className={`h-5 w-5 ${item.color}`} />
                    </div>
                    <p className="text-lg font-bold text-gray-900 dark:text-white">{item.value}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{item.title}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Projects by Tier</CardTitle>
            <CardDescription>Subscription distribution</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {tierEntries.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400">No projects yet.</p>
            )}
            {tierEntries.map(([tier, count]) => (
              <div key={tier} className="flex items-center justify-between">
                <span
                  className={`px-2 py-0.5 text-xs font-medium rounded-full capitalize ${
                    tier === 'enterprise'
                      ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300'
                      : tier === 'pro'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                  }`}
                >
                  {tier}
                </span>
                <span className="text-sm font-medium text-gray-900 dark:text-white">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { name: 'Manage Users', href: '/admin/users', desc: 'Roles, tiers, activation' },
          { name: 'All Projects', href: '/admin/projects', desc: 'Every project on the platform' },
          { name: 'Request Logs', href: '/admin/logs', desc: 'All traffic with filters' },
          { name: 'API Catalog', href: '/admin/apis', desc: 'Enable/disable demo APIs' },
        ].map((item) => (
          <Card
            key={item.name}
            className="cursor-pointer hover:border-purple-500 transition-colors"
            onClick={() => navigate(item.href)}
          >
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{item.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{item.desc}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-400" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
