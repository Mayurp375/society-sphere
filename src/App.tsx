
import React from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { SystemRulesProvider } from "./contexts/SystemRulesContext";
import { UserRole } from "./lib/types";
import ProtectedRoute from "./components/ProtectedRoute";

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
import TimesheetPage from "./pages/TimesheetPage";
import FundsPage from "./pages/FundsPage";
import EmergencyPage from "./pages/EmergencyPage";
import SocietiesPage from "./pages/SocietiesPage";
import ManagersPage from "./pages/ManagersPage";
import UsersPage from "./pages/UsersPage";
import PaymentsPage from "./pages/PaymentsPage";
import MemberPage from "./pages/MemberPage";

// Create a new QueryClient instance
const queryClient = new QueryClient();

const App = () => {
  return (
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <TooltipProvider>
            <AuthProvider>
              <SystemRulesProvider>
                <Toaster />
                <SonnerToaster />
                <Routes>
                  {/* Index page */}
                  <Route path="/" element={<Index />} />
                  
                  {/* Public routes */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/unauthorized" element={<Unauthorized />} />
                  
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
                    <Route path="/administration" element={<AdministrationPage />} />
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
                  
                  {/* Emergency Contacts - for members and committee */}
                  <Route element={<ProtectedRoute allowedRoles={[UserRole.MEMBER, UserRole.COMMITTEE, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT]} />}>
                    <Route path="/emergency" element={<EmergencyPage />} />
                  </Route>
                  
                  {/* Catch-all route */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </SystemRulesProvider>
            </AuthProvider>
          </TooltipProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </React.StrictMode>
  );
};

export default App;
