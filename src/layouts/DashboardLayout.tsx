import { useState, useEffect } from 'react';
import { Link, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSociety } from '@/contexts/SocietyContext';
import { UserRole } from '@/lib/types';
import {
  Building2,
  Home,
  Users,
  Calendar,
  TicketCheck,
  FileText,
  BriefcaseBusiness,
  Bell,
  Phone,
  UserCircle,
  LogOut,
  Menu,
  X,
  Database,
  UserPlus,
  Settings,
  Megaphone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn, mapStringToUserRole } from '@/lib/utils';
import NotificationDropdown from '@/components/notifications/NotificationDropdown';
import { supabase } from '@/integrations/supabase/client';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const { selectedSocietyId, setSelectedSocietyId, societies, setSocieties } = useSociety();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const location = useLocation();

  // On mount, load selectedSocietyId from localStorage if available
  useEffect(() => {
    const savedSocietyId = localStorage.getItem('selectedSocietyId');
    if (savedSocietyId) {
      setSelectedSocietyId(savedSocietyId);
    }
    // eslint-disable-next-line
  }, []);

  // Fetch societies based on user role and branch_id
  useEffect(() => {
  async function fetchSocietiesForUser() {
    if (!user) {
      setSocieties([]);
      return;
    }

    let query = supabase.from('societies').select('id, name').order('name');

    switch (user.role) {
      case UserRole.SUPER_ADMIN:
        // No filters needed
        break;

      case UserRole.ADMIN:
        if (user.branchId) query = query.eq('branch_id', user.branchId);
        break;

      case UserRole.MANAGER:
        if (user.branchId) {
          query = query.eq('branch_id', user.branchId).eq('manager_id', user.id);
        }
        break;

      // Add more roles here if needed
      default:
        setSocieties([]);
        return;
    }

    const { data: societies, error } = await query;
    const result = !error && societies ? societies : [];

    setSocieties(result);

    const savedSocietyId = localStorage.getItem('selectedSocietyId');
    if (result.length > 0 && !selectedSocietyId && !savedSocietyId) {
      const firstId = result[0].id;
      setSelectedSocietyId(firstId);
      localStorage.setItem('selectedSocietyId', firstId);
    }
  }

  fetchSocietiesForUser();
  // eslint-disable-next-line
}, [user]);
  // Persist selectedSocietyId to localStorage whenever it changes
  useEffect(() => {
    if (selectedSocietyId) {
      localStorage.setItem('selectedSocietyId', selectedSocietyId);
    }
  }, [selectedSocietyId]);

  // Navigation items with role-based access
  const navItems: NavItem[] = [
    {
      title: 'Dashboard',
      href: '/dashboard',
      icon: Home,
      roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER]
    },
    {
      title: 'Branch Management',
      href: '/branches',
      icon: Building2,
      roles: [UserRole.SUPER_ADMIN]
    },
    {
      title: 'Users',
      href: '/users',
      icon: UserPlus,
      roles: [UserRole.SUPER_ADMIN]
    },
    {
      title: 'Accounts',
      href: '/payments',
      icon: Database,
      roles: [UserRole.SUPER_ADMIN]
    },
    {
      title: 'Managers',
      href: '/managers',
      icon: Users,
      roles: [UserRole.ADMIN]
    },
    {
      title: 'Societies',
      href: '/societies',
      icon: Building2,
      roles: [UserRole.ADMIN]
    },
    {
      title: 'Society Members',
      href: '/members',
      icon: Users,
      roles: [UserRole.ADMIN, UserRole.MANAGER]
    },
    {
      title: 'Society Notice & Events',
      href: '/events',
      icon: Calendar,
      roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE]
    },
    {
      title: 'Tickets',
      href: '/tickets',
      icon: TicketCheck,
      roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]
    },
    {
      title: 'Maintenance',
      href: '/maintenance',
      icon: Settings,
      roles: [UserRole.ADMIN, UserRole.MANAGER]
    },
    {
      title: 'Finance',
      href: '/finance',
      icon: FileText,
      roles: [UserRole.ADMIN, UserRole.MANAGER]
    },
    {
      title: 'Administration',
      href: '/administration',
      icon: BriefcaseBusiness,
      roles: [UserRole.ADMIN, UserRole.MANAGER]
    },
    {
      title: 'Advertisement',
      href: '/advertisement',
      icon: Megaphone,
      roles: [UserRole.ADMIN]
    },
    {
      title: 'Timesheet',
      href: '/timesheet',
      icon: FileText,
      roles: [UserRole.MANAGER]
    },
    {
      title: 'Society Funds',
      href: '/funds',
      icon: BriefcaseBusiness,
      roles: [UserRole.SCT]
    },
    {
      title: 'Contacts',
      href: '/emergency',
      icon: Phone,
      roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]
    },
    {
      title: 'Profile',
      href: '/profile',
      icon: UserCircle,
      roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]
    },
  ];

  // Filter navigation items based on user role
  const filteredNavItems = navItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  // Redirect to access denied page if user role is not allowed to access dashboard
  if (user?.role === UserRole.SCT || user?.role === UserRole.COMMITTEE || user?.role === UserRole.MEMBER) {
    if (location.pathname === '/dashboard') {
      return <Navigate to="/tickets" replace />;
    }
  }

  function toggleSidebar() {
    setIsSidebarOpen(prev => !prev);
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300 ease-in-out",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Sidebar header */}
        <div className="flex h-16 items-center justify-between px-4">
          <Link to="/dashboard" className="flex items-center space-x-2">
            <Building2 className="h-6 w-6 text-sidebar-primary" />
            <span className="text-xl font-bold text-sidebar-foreground">SocietySphere</span>
          </Link>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={toggleSidebar}
            className="text-sidebar-foreground md:hidden"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
        
        <Separator className="bg-sidebar-border" />
        
        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {filteredNavItems.map((item) => (
              <li key={item.href}>
                <Link
                  to={item.href}
                  className={cn(
                    "flex items-center rounded-md px-4 py-2 text-sm font-medium transition-colors",
                    location.pathname === item.href || location.pathname.startsWith(`${item.href}/`)
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        
        {/* Sidebar footer */}
        <div className="border-t border-sidebar-border p-4">
          <Button 
            variant="ghost" 
            className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
            onClick={logout}
          >
            <LogOut className="mr-3 h-5 w-5" />
            Logout
          </Button>
        </div>
      </aside>
      
      {/* Main content */}
      <div className={cn(
        "flex flex-1 flex-col transition-all duration-300 ease-in-out",
        isSidebarOpen ? "md:ml-64" : "ml-0"
      )}>
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center border-b bg-background px-4 md:px-6">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={toggleSidebar} 
            className="mr-4"
          >
            <Menu className="h-5 w-5" />
          </Button>
          {/* Society Selection Dropdown for Admins/Managers */}
          {(user?.role === UserRole.ADMIN || user?.role === UserRole.MANAGER) && (
            <div className="flex items-center ml-2">
              <Select
                value={selectedSocietyId}
                onValueChange={(val) => {
                  setSelectedSocietyId(val);
                  localStorage.setItem('selectedSocietyId', val);
                }}
              >
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select Society" />
                </SelectTrigger>
                <SelectContent>
                  {societies
                    .filter(soc => soc.id && soc.id.trim() !== '')
                    .map(soc => (
                      <SelectItem key={soc.id} value={soc.id}>{soc.name}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="ml-auto flex items-center space-x-4">
            <NotificationDropdown />
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium">
                {user?.name} ({user?.role})
              </span>
            </div>
          </div>
        </header>
        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
