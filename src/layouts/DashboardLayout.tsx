
import { useState, useEffect } from 'react';
import { Link, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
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
import { cn } from '@/lib/utils';
import NotificationDropdown from '@/components/notifications/NotificationDropdown';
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const location = useLocation();

  // Societies dropdown state
  const [societies, setSocieties] = useState<{ id: string; name: string }[]>([]);
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>("");

  useEffect(() => {
    // Fetch societies based on user role and access
    const fetchSocieties = async () => {
      try {
        let url = '/api/societies';
        
        // Filter societies based on user role
        if (user?.role === UserRole.ADMIN) {
          // Admins can see societies in their branch
          url = `/api/societies?branch_id=${user.branchId}`;
        } else if (user?.role === UserRole.MANAGER) {
          // Managers can see only assigned societies
          url = `/api/societies?manager_id=${user.id}`;
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        setSocieties(data || []);
        if (data && data.length > 0 && !selectedSocietyId) {
          setSelectedSocietyId(data[0].id);
        }
      } catch (error) {
        console.error('Error fetching societies:', error);
        setSocieties([]);
      }
    };

    // Only fetch societies for Admin and Manager roles
    if (user && (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER)) {
      fetchSocieties();
    }
  }, [user, selectedSocietyId]);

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

  // Check if user should see society selector
  const shouldShowSocietySelector = user && (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER);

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
          
          {/* Society Selection Dropdown - Only for Admin and Manager */}
          {shouldShowSocietySelector && societies.length > 0 && (
            <div className="flex items-center ml-2">
              <Select
                value={selectedSocietyId}
                onValueChange={setSelectedSocietyId}
              >
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select Society" />
                </SelectTrigger>
                <SelectContent>
                  {societies.map(society => (
                    <SelectItem key={society.id} value={society.id}>
                      {society.name}
                    </SelectItem>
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
