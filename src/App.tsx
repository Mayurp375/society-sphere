
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { UserRole } from '@/lib/types';

// Pages
import Dashboard from '@/pages/Dashboard';
import Index from '@/pages/Index';
import Login from '@/pages/Login';
import NotFound from '@/pages/NotFound';
import Unauthorized from '@/pages/Unauthorized';
import ProfilePage from '@/pages/ProfilePage';
import BranchesPage from '@/pages/BranchesPage';
import UsersPage from '@/pages/UsersPage';
import SocietiesPage from '@/pages/SocietiesPage';
import ManagersPage from '@/pages/ManagersPage';
import MemberPage from '@/pages/MemberPage';
import EventsPage from '@/pages/EventsPage';
import TicketsPage from '@/pages/TicketsPage';
import MaintenancePage from '@/pages/MaintenancePage';
import FinancePage from '@/pages/FinancePage';
import AdministrationPage from '@/pages/AdministrationPage';
import EmergencyPage from '@/pages/EmergencyPage';
import FundsPage from '@/pages/FundsPage';
import PaymentsPage from '@/pages/PaymentsPage';
import TimesheetPage from '@/pages/TimesheetPage';
import TimesheetAdminPage from '@/pages/TimesheetAdminPage';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/login" element={<Login />} />
        <Route path="/unauthorized" element={<Unauthorized />} />
        
        {/* Protected Routes */}
        <Route element={<Layout />}>
          {/* Dashboard */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER]}>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          
          {/* Branch Management (Super Admin only) */}
          <Route 
            path="/branches" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}>
                <BranchesPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Users (Super Admin only) */}
          <Route 
            path="/users" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}>
                <UsersPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Payment Management (Super Admin only) */}
          <Route 
            path="/payments" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}>
                <PaymentsPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Societies (Admin only) */}
          <Route 
            path="/societies" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <SocietiesPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Managers (Admin only) */}
          <Route 
            path="/managers" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <ManagersPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Members (Admin & Manager) */}
          <Route 
            path="/members" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}>
                <MemberPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Events (Admin, Manager, SCT, Committee) */}
          <Route 
            path="/events" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE]}>
                <EventsPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Tickets (All authenticated users) */}
          <Route 
            path="/tickets" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]}>
                <TicketsPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Maintenance (Admin & Manager) */}
          <Route 
            path="/maintenance" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}>
                <MaintenancePage />
              </ProtectedRoute>
            } 
          />
          
          {/* Finance (Admin & Manager) */}
          <Route 
            path="/finance" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}>
                <FinancePage />
              </ProtectedRoute>
            } 
          />
          
          {/* Administration (Admin & Manager) */}
          <Route 
            path="/administration" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}>
                <AdministrationPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Timesheet (Manager) */}
          <Route 
            path="/timesheet" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.MANAGER]}>
                <TimesheetPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Timesheet Admin (Admin) */}
          <Route 
            path="/timesheet-admin" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <TimesheetAdminPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Society Funds (SCT) */}
          <Route 
            path="/funds" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.SCT]}>
                <FundsPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Emergency Contacts (All authenticated users) */}
          <Route 
            path="/emergency" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]}>
                <EmergencyPage />
              </ProtectedRoute>
            } 
          />
          
          {/* User Profile (All authenticated users) */}
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]}>
                <ProfilePage />
              </ProtectedRoute>
            } 
          />
        </Route>
        
        {/* 404 Page */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

export default App;
