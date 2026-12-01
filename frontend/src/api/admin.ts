import { apiClient } from './client';
import {
  PlatformStats,
  AdminUser,
  AdminProject,
  AdminLog,
  AdminAPIDefinition,
  PaginatedResponse,
} from '../types/admin';

export interface ListParams {
  page?: number;
  page_size?: number;
  search?: string;
  role?: string;
  tier?: string;
  is_active?: string;
  status_code?: string;
  method?: string;
  project?: string;
  owner?: string;
  is_error?: string;
}

const toParams = (params?: ListParams) => {
  const search = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        search.append(key, String(value));
      }
    });
  }
  return search.toString();
};

export const adminAPI = {
  // Stats
  getStats: async (): Promise<PlatformStats> => {
    const response = await apiClient.get<PlatformStats>('/api/admin/stats/');
    return response.data;
  },

  // Users
  listUsers: async (params?: ListParams): Promise<PaginatedResponse<AdminUser>> => {
    const response = await apiClient.get<PaginatedResponse<AdminUser>>(
      `/api/admin/users/?${toParams(params)}`
    );
    return response.data;
  },

  updateUser: async (
    id: number,
    data: Partial<Pick<AdminUser, 'role' | 'subscription_tier' | 'is_active'>>
  ): Promise<AdminUser> => {
    const response = await apiClient.patch<AdminUser>(`/api/admin/users/${id}/`, data);
    return response.data;
  },

  // Projects
  listProjects: async (params?: ListParams): Promise<PaginatedResponse<AdminProject>> => {
    const response = await apiClient.get<PaginatedResponse<AdminProject>>(
      `/api/admin/projects/?${toParams(params)}`
    );
    return response.data;
  },

  updateProject: async (
    id: number,
    data: Partial<Pick<AdminProject, 'tier' | 'is_active'>>
  ): Promise<AdminProject> => {
    const response = await apiClient.patch<AdminProject>(`/api/admin/projects/${id}/`, data);
    return response.data;
  },

  // Logs
  listLogs: async (params?: ListParams): Promise<PaginatedResponse<AdminLog>> => {
    const response = await apiClient.get<PaginatedResponse<AdminLog>>(
      `/api/admin/logs/?${toParams(params)}`
    );
    return response.data;
  },

  // API definitions
  listAPIs: async (params?: ListParams): Promise<PaginatedResponse<AdminAPIDefinition>> => {
    const response = await apiClient.get<PaginatedResponse<AdminAPIDefinition>>(
      `/api/admin/apis/?${toParams(params)}`
    );
    return response.data;
  },

  updateAPI: async (
    id: number,
    data: Partial<Pick<AdminAPIDefinition, 'is_active' | 'default_rate_limit' | 'description'>>
  ): Promise<AdminAPIDefinition> => {
    const response = await apiClient.patch<AdminAPIDefinition>(`/api/admin/apis/${id}/`, data);
    return response.data;
  },
};
