
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { SystemRulesProvider } from "./contexts/SystemRulesContext";
import { UserRole } from "./lib/types";
import ProtectedRoute from "./components/ProtectedRoute";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import Unauthorized from "./pages/Unauthorized";
import BranchesPage from "./pages/BranchesPage";
import ProfilePage from "./pages/ProfilePage";
import TicketsPage from "./pages/TicketsPage";
import EventsPage from "./pages/EventsPage";
import MembersPage from "./pages/MembersPage";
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

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <SystemRulesProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <Routes>
              {/* Redirect root to login or dashboard based on auth */}
              <Route path="/" element={<Navigate to="/login" replace />} />
              
              {/* Public routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/unauthorized" element={<Unauthorized />} />
              
              {/* Protected routes - accessible by any authenticated user */}
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/tickets" element={<TicketsPage />} />
              </Route>
              
              {/* Super admin routes */}
              <Route element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]} />}>
                <Route path="/branches" element={<BranchesPage />} />
                <Route path="/users" element={<UsersPage />} />
                <Route path="/payments" element={<PaymentsPage />} />
              </Route>
              
              {/* Admin routes */}
              <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]} />}>
                <Route path="/societies" element={<SocietiesPage />} />
                <Route path="/managers" element={<ManagersPage />} />
              </Route>
              
              {/* Admin and manager routes */}
              <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]} />}>
                <Route path="/members" element={<MembersPage />} />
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
              
              {/* Emergency Contacts - only for members and committee (removed from admin) */}
              <Route element={<ProtectedRoute allowedRoles={[UserRole.MEMBER, UserRole.COMMITTEE]} />}>
                <Route path="/emergency" element={<EmergencyPage />} />
              </Route>
              
              {/* Catch-all route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </TooltipProvider>
        </SystemRulesProvider>
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
