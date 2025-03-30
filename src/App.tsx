
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { UserRole } from "./lib/types";
import ProtectedRoute from "./components/ProtectedRoute";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import Unauthorized from "./pages/Unauthorized";
import BranchesPage from "./pages/BranchesPage";
import ConfigurationPage from "./pages/ConfigurationPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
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
              <Route path="/profile" element={<Dashboard />} /> {/* Placeholder */}
              <Route path="/emergency" element={<Dashboard />} /> {/* Placeholder */}
            </Route>
            
            {/* Super admin routes */}
            <Route element={<ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]} />}>
              <Route path="/branches" element={<BranchesPage />} />
              <Route path="/configuration/:branchId" element={<ConfigurationPage />} />
            </Route>
            
            {/* Admin routes */}
            <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]} />}>
              <Route path="/societies" element={<Dashboard />} /> {/* Placeholder */}
              <Route path="/managers" element={<Dashboard />} /> {/* Placeholder */}
            </Route>
            
            {/* Admin and manager routes */}
            <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]} />}>
              <Route path="/members" element={<Dashboard />} /> {/* Placeholder */}
              <Route path="/maintenance" element={<Dashboard />} /> {/* Placeholder */}
              <Route path="/finance" element={<Dashboard />} /> {/* Placeholder */}
              <Route path="/administration" element={<Dashboard />} /> {/* Placeholder */}
            </Route>
            
            {/* Admin, manager, SCT, committee routes */}
            <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE]} />}>
              <Route path="/events" element={<Dashboard />} /> {/* Placeholder */}
            </Route>
            
            {/* All user types can access tickets */}
            <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]} />}>
              <Route path="/tickets" element={<Dashboard />} /> {/* Placeholder */}
            </Route>
            
            {/* Manager only routes */}
            <Route element={<ProtectedRoute allowedRoles={[UserRole.MANAGER]} />}>
              <Route path="/timesheet" element={<Dashboard />} /> {/* Placeholder */}
            </Route>
            
            {/* SCT only routes */}
            <Route element={<ProtectedRoute allowedRoles={[UserRole.SCT]} />}>
              <Route path="/funds" element={<Dashboard />} /> {/* Placeholder */}
            </Route>
            
            {/* Catch-all route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TooltipProvider>
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
