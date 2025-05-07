
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import DashboardLayout from '@/layouts/DashboardLayout';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  redirectPath?: string;
  requiresSocietyId?: boolean;
  requiresBranchId?: boolean;
}

const ProtectedRoute = ({ 
  allowedRoles, 
  redirectPath = "/unauthorized",
  requiresSocietyId = false,
  requiresBranchId = false
}: ProtectedRouteProps) => {
  const { user, isAuthenticated, isLoading, hasPermission } = useAuth();
  const location = useLocation();

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="h-16 w-16 animate-spin rounded-full border-b-2 border-t-2 border-primary"></div>
      </div>
    );
  }

  // If not authenticated, redirect to login with return path
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If allowedRoles is specified, check permissions
  if (allowedRoles && !hasPermission(allowedRoles)) {
    return <Navigate to={redirectPath} replace />;
  }

  // For debugging purposes, log what we're checking
  console.log('Checking societyId requirement:', requiresSocietyId);
  console.log('User societyId:', user?.societyId);
  
  // Check for emergency page (allow access regardless of societyId)
  const isEmergencyPage = location.pathname === '/emergency';
  
  // Check for required society ID, but allow access to emergency page
  if (requiresSocietyId && !user?.societyId && !isEmergencyPage && location.pathname !== '/tickets') {
    return <Navigate to="/unauthorized" state={{ message: "You need to be associated with a society to access this page" }} replace />;
  }

  // Check for required branch ID
  if (requiresBranchId && !user?.branchId && user?.role !== UserRole.SUPER_ADMIN) {
    return <Navigate to="/unauthorized" state={{ message: "You need to be associated with a branch to access this page" }} replace />;
  }

  // Render the child routes within the dashboard layout
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
};

export default ProtectedRoute;
