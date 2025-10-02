
import React, { useEffect, useState } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { SocietyProvider } from "./contexts/SocietyContext";
import { UserRole } from "./lib/types";
import ProtectedRoute from "./components/ProtectedRoute";
import MobileLayout from "./layouts/MobileLayout";

// Pages
import Index from "./pages/Index";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import Unauthorized from "./pages/Unauthorized";
import BranchesPage from "./pages/BranchesPage";
import ProfilePage from "./pages/ProfilePage";
import TicketsPage from "./pages/TicketsPage";
import EventsPage from "./pages/EventsPage";
import MaintenancePage from "./pages/MaintenancePage";
import FinancePage from "./pages/FinancePage";
import AdministrationPage from "./pages/AdministrationPage";
import AdvertisementPage from "./pages/AdvertisementPage";
import TimesheetPage from "./pages/TimesheetPage";
import FundsPage from "./pages/FundsPage";
import EmergencyPage from "./pages/EmergencyPage";
import SocietiesPage from "./pages/SocietiesPage";
import ManagersPage from "./pages/ManagersPage";
import UsersPage from "./pages/UsersPage";
import PaymentsPage from "./pages/PaymentsPage";
import MemberPage from "./pages/MemberPage";
import NotificationsPage from './pages/NotificationsPage';
import CashBookPage from './pages/CashBookPage';
import BankBookPage from './pages/BankBookPage';

// Create a new QueryClient instance
const queryClient = new QueryClient();

// Function to detect if the app is running as a mobile app
const isMobileApp = () => {
  // Check if running in Capacitor container
  return !!(window as any).Capacitor;
};

const App = () => {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    // Set mobile status on mount and when the Capacitor global becomes available
    setIsMobile(isMobileApp());
    
    // For development testing, you can uncomment this to simulate mobile
    // setIsMobile(true);
  }, []);

  return (
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <Router>
          <AuthProvider>
            <SocietyProvider>
              <TooltipProvider>
                <Toaster />
                <SonnerToaster />
                <Routes>
                  {/* Index page */}
                  <Route path="/" element={<Index />} />
                  
                  {/* Public routes */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/unauthorized" element={<Unauthorized />} />
                  
                  {isMobile ? (
                    // Mobile-specific routes with MobileLayout
                    <>
                      {/* Protected routes for mobile users (SCT, Committee, Member, Manager) */}
                      <Route element={
                        <ProtectedRoute 
                          allowedRoles={[UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]}
                          redirectPath="/unauthorized"
                        />
                      }>
                        <Route path="/dashboard" element={<Navigate to="/tickets" replace />} />
                        <Route path="/profile" element={
                          <MobileLayout>
                            <ProfilePage />
                          </MobileLayout>
                        } />
                        <Route path="/tickets" element={
                          <MobileLayout>
                            <TicketsPage />
                          </MobileLayout>
                        } />
                        <Route path="/emergency" element={
                          <MobileLayout>
                            <EmergencyPage />
                          </MobileLayout>
                        } />
                      </Route>
                      
                      {/* Manager-specific routes */}
                      <Route element={
                        <ProtectedRoute 
                          allowedRoles={[UserRole.MANAGER]}
                          redirectPath="/unauthorized"
                        />
                      }>
                        <Route path="/maintenance" element={
                          <MobileLayout>
                            <MaintenancePage />
                          </MobileLayout>
                        } />
                        <Route path="/events" element={
                          <MobileLayout>
                            <EventsPage />
                          </MobileLayout>
                        } />
                        <Route path="/timesheet" element={
                          <MobileLayout>
                            <TimesheetPage />
                          </MobileLayout>
                        } />
                      </Route>
                      
                      {/* SCT-specific routes */}
                      <Route element={
                        <ProtectedRoute 
                          allowedRoles={[UserRole.SCT]}
                          redirectPath="/unauthorized"
                        />
                      }>
                        <Route path="/funds" element={
                          <MobileLayout>
                            <FundsPage />
                          </MobileLayout>
                        } />
                        <Route path="/events" element={
                          <MobileLayout>
                            <EventsPage />
                          </MobileLayout>
                        } />
                      </Route>
                      
                      {/* Committee-specific routes */}
                      <Route element={
                        <ProtectedRoute 
                          allowedRoles={[UserRole.COMMITTEE]}
                          redirectPath="/unauthorized"
                        />
                      }>
                        <Route path="/events" element={
                          <MobileLayout>
                            <EventsPage />
                          </MobileLayout>
                        } />
                      </Route>
                      
                      {/* Add NotificationsPage route before the catch-all route */}
                      <Route element={<ProtectedRoute />}>
                        <Route path="/notifications" element={<NotificationsPage />} />
                      </Route>
                      
                      {/* Catch-all route */}
                      <Route path="*" element={<NotFound />} />
                    </>
                  ) : (
                    // Regular web routes
                    <>
                      {/* Protected routes for all authenticated users */}
                      <Route element={<ProtectedRoute />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/profile" element={<ProfilePage />} />
                      </Route>
                      
                      {/* Routes requiring society association */}
                      <Route element={<ProtectedRoute requiresSocietyId={true} />}>
                        <Route path="/tickets" element={<TicketsPage />} />
                      </Route>
                      
                      {/* Super admin routes */}
                      <Route element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]} />}>
                        <Route path="/branches" element={<BranchesPage />} />
                        <Route path="/users" element={<UsersPage />} />
                        <Route path="/payments" element={<PaymentsPage />} />
                      </Route>
                      
                      {/* Admin routes with branch requirement */}
                      <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]} requiresBranchId={true} />}>
                        <Route path="/societies" element={<SocietiesPage />} />
                        <Route path="/managers" element={<ManagersPage />} />
                      </Route>
                      
                      {/* Routes requiring society or branch association */}
                      <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]} />}>
                        <Route path="/members" element={<MemberPage />} />
                        <Route path="/maintenance" element={<MaintenancePage />} />
                        <Route path="/finance" element={<FinancePage />} />
                        <Route path="/finance/cash-book" element={<CashBookPage />} />
                        <Route path="/finance/bank-book" element={<BankBookPage />} />
                        <Route path="/administration" element={<AdministrationPage />} />
                      </Route>
                      
                      {/* Admin only routes */}
                      <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]} />}>
                        <Route path="/advertisement" element={<AdvertisementPage />} />
                      </Route>
                      
                      {/* Admin, manager, SCT, committee routes */}
                      <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE]} />}>
                        <Route path="/events" element={<EventsPage />} />
                      </Route>
                      
                      {/* Manager only routes */}
                      <Route element={<ProtectedRoute allowedRoles={[UserRole.MANAGER]} />}>
                        <Route path="/timesheet" element={<TimesheetPage />} />
                      </Route>
                      
                      {/* SCT only routes */}
                      <Route element={<ProtectedRoute allowedRoles={[UserRole.SCT]} />}>
                        <Route path="/funds" element={<FundsPage />} />
                      </Route>
                      
                      {/* Contacts - for members and committee */}
                      <Route element={<ProtectedRoute allowedRoles={[UserRole.MEMBER, UserRole.COMMITTEE, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT]} />}>
                        <Route path="/emergency" element={<EmergencyPage />} />
                      </Route>
                      
                      {/* Add NotificationsPage route */}
                      <Route element={<ProtectedRoute />}>
                        <Route path="/notifications" element={<NotificationsPage />} />
                      </Route>
                      
                      {/* Catch-all route */}
                      <Route path="*" element={<NotFound />} />
                    </>
                  )}
                </Routes>
              </TooltipProvider>
            </SocietyProvider>
          </AuthProvider>
        </Router>
      </QueryClientProvider>
    </React.StrictMode>
  );
};

export default App;
