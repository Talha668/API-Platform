// Admin dashboard types

export interface PlatformStats {
  total_users: number;
  active_users: number;
  total_projects: number;
  active_projects: number;
  total_api_keys: number;
  active_api_keys: number;
  total_requests: number;
  requests_today: number;
  successful_requests: number;
  failed_requests: number;
  error_rate: number;
  avg_response_time: number;
  total_apis: number;
  active_apis: number;
  tier_distribution: Record<string, number>;
}

export interface AdminUser {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  company: string | null;
  bio: string | null;
  role: 'user' | 'admin';
  subscription_tier: 'free' | 'pro' | 'enterprise';
  is_active: boolean;
  is_staff: boolean;
  last_login: string | null;
  date_joined: string;
  last_active_at: string;
  projects_count: number;
  total_requests: number;
}

export interface AdminProject {
  id: number;
  name: string;
  description: string | null;
  owner_id: number;
  owner_email: string;
  is_active: boolean;
  tier: 'free' | 'pro' | 'enterprise';
  custom_rate_limit: number | null;
  created_at: string;
  updated_at: string;
  total_requests: number;
  error_rate: number;
  avg_response_time: number;
  api_keys_count: number;
  enabled_apis_count: number;
}

export interface AdminLog {
  id: number;
  project: number | null;
  project_name: string | null;
  owner_email: string | null;
  method: string;
  path: string;
  full_url: string | null;
  status_code: number;
  response_time: number;
  ip_address: string;
  user_agent: string | null;
  is_error: boolean;
  created_at: string;
}

export interface AdminAPIDefinition {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  path: string;
  method: string;
  category_name: string | null;
  requires_auth: boolean;
  is_active: boolean;
  default_rate_limit: number;
  enabled_for_projects: number;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
