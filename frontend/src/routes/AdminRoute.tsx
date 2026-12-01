import React from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { useAuthContext } from '../context/AuthContext';

interface AdminRouteProps {
  children: React.ReactNode;
}

/**
 * Route guard that only lets platform admins through.
 * Regular users see a friendly "no access" page instead of a redirect loop.
 */
export const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuthContext();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  const isAdmin = user?.role === 'admin';
  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center px-4">
          <ShieldOff className="h-14 w-14 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Admin access required
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2 max-w-sm">
            Your account does not have permission to view the admin dashboard.
            Ask a platform administrator to upgrade your role.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
