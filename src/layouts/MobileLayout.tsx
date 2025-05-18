
import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import { SidebarProvider } from '@/components/ui/sidebar';
import { 
  Home, 
  User, 
  Ticket, 
  Bell, 
  Calendar, 
  Clock, 
  FileText,
  Phone,
  HelpCircle,
  LogOut
} from 'lucide-react';
import NotificationDropdown from '@/components/notifications/NotificationDropdown';
import ClockInOutButton from '@/components/timesheet/ClockInOutButton';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar
} from '@/components/ui/sidebar';

// Mobile-specific sidebar component that only shows navigation for specific roles
const MobileSidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { setOpen, isMobile } = useSidebar();

  // Check if the current path matches the given path
  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  // Handle navigation with sidebar closing for mobile
  const handleNavigate = (path: string) => {
    navigate(path);
    if (isMobile) {
      setOpen(false);
    }
  };

  // Handle logout with sidebar closing for mobile
  const handleLogout = () => {
    if (isMobile) {
      setOpen(false);
    }
    logout();
  };

  // Define navigation items based on user role
  const getNavItems = () => {
    const items = [
      {
        title: 'Profile',
        path: '/profile',
        icon: User,
        roles: [UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]
      },
      {
        title: 'Tickets',
        path: '/tickets',
        icon: Ticket,
        roles: [UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]
      },
      {
        title: 'Contacts',
        path: '/emergency',
        icon: Phone,
        roles: [UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]
      }
    ];

    // Manager-specific items
    if (user?.role === UserRole.MANAGER) {
      items.push(
        {
          title: 'Maintenance',
          path: '/maintenance',
          icon: Bell,
          roles: [UserRole.MANAGER]
        },
        {
          title: 'Society Notice & Events',
          path: '/events',
          icon: Calendar,
          roles: [UserRole.MANAGER]
        },
        {
          title: 'Timesheet',
          path: '/timesheet',
          icon: Clock,
          roles: [UserRole.MANAGER]
        }
      );
    }

    // SCT-specific items
    if (user?.role === UserRole.SCT) {
      items.push(
        {
          title: 'Society Notice & Events',
          path: '/events',
          icon: Calendar,
          roles: [UserRole.SCT]
        },
        {
          title: 'Society Funds',
          path: '/funds',
          icon: FileText,
          roles: [UserRole.SCT]
        }
      );
    }

    // Committee-specific items
    if (user?.role === UserRole.COMMITTEE) {
      items.push(
        {
          title: 'Society Notice & Events',
          path: '/events',
          icon: Calendar,
          roles: [UserRole.COMMITTEE]
        }
      );
    }

    return items.filter(item => user && item.roles.includes(user.role));
  };

  const navItems = getNavItems();

  return (
    <Sidebar>
      <SidebarHeader className="text-center p-4">
        <div className="font-bold text-lg">SocietySphere</div>
        <div className="text-xs text-muted-foreground">
          {user ? `${user.name} (${user.role})` : 'Not logged in'}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton 
                    isActive={isActive(item.path)}
                    onClick={() => handleNavigate(item.path)}
                    tooltip={item.title}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => handleNavigate('/help')}>
              <HelpCircle />
              <span>Help & Support</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleLogout}>
              <LogOut />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

// Mobile layout component
export const MobileLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [attendanceRefreshTrigger, setAttendanceRefreshTrigger] = useState(0);
  const location = useLocation();
  
  // Check if the user is a Manager
  const isManager = user?.role === UserRole.MANAGER;
  
  // Set initial sidebar state based on screen size
  useEffect(() => {
    const handleResize = () => {
      setSidebarOpen(false); // Always start closed on mobile
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Close sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleAttendanceSuccess = () => {
    setAttendanceRefreshTrigger(prev => prev + 1);
  };

  // Check if user has an allowed role for mobile app
  const hasAllowedRole = user && [
    UserRole.MANAGER, 
    UserRole.SCT, 
    UserRole.COMMITTEE, 
    UserRole.MEMBER
  ].includes(user.role);

  // Redirect unauthorized users
  if (user && !hasAllowedRole) {
    return <Navigate to="/unauthorized" state={{ message: "This mobile app is only for Managers, SCT, Committee members, and Regular members" }} />;
  }
  
  return (
    <SidebarProvider defaultOpen={false} open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <div className="min-h-screen bg-background flex w-full">
        <MobileSidebar />
        <div className="flex-1 w-full overflow-y-auto">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-4">
            <div></div>
            <div className="flex items-center gap-2">
              {isManager && (
                <div className="max-w-[180px]">
                  <ClockInOutButton onSuccess={handleAttendanceSuccess} />
                </div>
              )}
              <NotificationDropdown />
            </div>
          </header>
          <main className="px-4 py-6">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default MobileLayout;
