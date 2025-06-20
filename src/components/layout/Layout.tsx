import React, { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { SidebarProvider } from '@/components/ui/sidebar';
import AppSidebar from '@/components/navigation/AppSidebar';
import { useLocation } from 'react-router-dom';
import NotificationDropdown from '@/components/notifications/NotificationDropdown';
import ClockInOutButton from '@/components/timesheet/ClockInOutButton';
import { UserRole } from '@/lib/types';
import { ThemeProvider } from '@/components/providers/ThemeProvider';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  
  // Set initial sidebar state based on screen size
  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth < 768;
      setSidebarOpen(!isMobile);
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Close sidebar on route change in mobile view
  useEffect(() => {
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  // Log branch information for debugging
  useEffect(() => {
    if (user) {
      console.log('Current user branch ID:', user.branchId);
    }
  }, [user]);

  // Check if the user is a Manager to display ClockInOutButton
  const isManager = user?.role === UserRole.MANAGER;
  
  // Check if we're on the Events or Maintenance page
  const isEventsPage = location.pathname === '/events';
  const isMaintenancePage = location.pathname === '/maintenance';
  const showSocietySelection = isEventsPage || isMaintenancePage;
  
  return (
    <ThemeProvider>
      <SidebarProvider defaultOpen={window.innerWidth >= 768} open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <div className="min-h-screen bg-background flex w-full">
          <AppSidebar />
          <div className="flex-1 w-full overflow-y-auto">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-4 md:px-6">
              <div className="flex items-center gap-4">
                {/* Society Selection - show on Events and Maintenance pages */}
                {showSocietySelection && (
                  <div className="text-sm font-medium text-muted-foreground">
                    Society Selection (To be implemented)
                  </div>
                )}
              </div>
              <div className="flex items-center gap-4">
                {isManager && <ClockInOutButton onSuccess={() => {}} compact={true} />}
                <NotificationDropdown />
                <div className="text-sm font-medium">
                  {user?.name && `${user.name} (${user.role})`}
                </div>
              </div>
            </header>
            <main className="px-4 py-6">
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </ThemeProvider>
  );
};
