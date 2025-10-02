import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, 
  Building, 
  Users, 
  Calendar, 
  Ticket, 
  Settings, 
  FileText,
  Bell,
  HelpCircle,
  LogOut,
  UserPlus,
  CreditCard,
  Database,
  Clock,
  Megaphone,
  ChevronDown,
  DollarSign,
  Landmark
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { useIsMobile } from '@/hooks/use-mobile';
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
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarSeparator,
  useSidebar
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export const AppSidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { setOpen, isMobile } = useSidebar();
  
  // Auto-expand Finance dropdown when on finance pages
  const isOnFinancePage = location.pathname.startsWith('/finance');
  const [isFinanceOpen, setIsFinanceOpen] = React.useState(isOnFinancePage);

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

  // Get menu items based on user role
  const getMenuItems = () => {
    // Common menu items for all users
    const commonItems = [
      {
        title: 'Dashboard',
        path: '/dashboard',
        icon: Home,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER]
      },
      {
        title: 'Profile',
        path: '/profile',
        icon: Users,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]
      },
      {
        title: 'Tickets',
        path: '/tickets',
        icon: Ticket,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]
      },
      {
        title: 'Emergency',
        path: '/emergency',
        icon: Bell,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER]
      }
    ];

    // Super Admin items
    const superAdminItems = [
      {
        title: 'Branches',
        path: '/branches',
        icon: Building,
        roles: [UserRole.SUPER_ADMIN]
      },
      {
        title: 'Configuration',
        path: '/configuration',
        icon: Settings,
        roles: [UserRole.SUPER_ADMIN]
      },
      {
        title: 'Users',
        path: '/users',
        icon: UserPlus,
        roles: [UserRole.SUPER_ADMIN]
      },
      {
        title: 'Accounts',
        path: '/payments',
        icon: Database,
        roles: [UserRole.SUPER_ADMIN]
      }
    ];

    // Admin & Management items
    const adminItems = [
      {
        title: 'Managers',
        path: '/managers',
        icon: Users,
        roles: [UserRole.ADMIN]
      },
      {
        title: 'Societies',
        path: '/societies',
        icon: Building,
        roles: [UserRole.ADMIN]
      },
      // Keep the Members menu item but it will point to a non-existent page
      {
        title: 'Members',
        path: '/members',
        icon: Users,
        roles: [UserRole.ADMIN, UserRole.MANAGER]
      },
      {
        title: 'Society Notice & Events',
        path: '/events',
        icon: Calendar,
        roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.COMMITTEE]
      },
      {
        title: 'Maintenance',
        path: '/maintenance',
        icon: Settings,
        roles: [UserRole.ADMIN, UserRole.MANAGER]
      },
      {
        title: 'Administration',
        path: '/administration',
        icon: Settings,
        roles: [UserRole.ADMIN, UserRole.MANAGER]
      },
      {
        title: 'Advertisement',
        path: '/advertisement',
        icon: Megaphone,
        roles: [UserRole.ADMIN]
      },
      // New item for Admin to access Manager Timesheets
      {
        title: 'Manager Timesheets',
        path: '/manager-timesheets',
        icon: Clock,
        roles: [UserRole.ADMIN]
      }
    ];

    // Role-specific items
    const roleSpecificItems = [
      {
        title: 'Timesheet',
        path: '/timesheet',
        icon: Calendar,
        roles: [UserRole.MANAGER]
      },
      {
        title: 'Funds',
        path: '/funds',
        icon: FileText,
        roles: [UserRole.SCT]
      }
    ];

    // Filter items based on user's role
    const filteredCommonItems = commonItems.filter(item => 
      user && item.roles.includes(user.role)
    );
    
    const filteredSuperAdminItems = superAdminItems.filter(item => 
      user && item.roles.includes(user.role)
    );
    
    const filteredAdminItems = adminItems.filter(item => 
      user && item.roles.includes(user.role)
    );
    
    const filteredRoleSpecificItems = roleSpecificItems.filter(item => 
      user && item.roles.includes(user.role)
    );

    return {
      commonItems: filteredCommonItems,
      superAdminItems: filteredSuperAdminItems,
      adminItems: filteredAdminItems,
      roleSpecificItems: filteredRoleSpecificItems
    };
  };

  const { commonItems, superAdminItems, adminItems, roleSpecificItems } = getMenuItems();

  return (
    <Sidebar>
      <SidebarHeader className="text-center p-4">
        <div className="font-bold text-lg">SocietySphere</div>
        <div className="text-xs text-muted-foreground">
          {user ? `Logged in as ${user.name}` : 'Not logged in'}
        </div>
      </SidebarHeader>

      <SidebarContent>
        {/* Common navigation items */}
        <SidebarGroup>
          <SidebarGroupLabel>General</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {commonItems.map((item) => (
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

        {/* Super Admin items */}
        {superAdminItems.length > 0 && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Super Admin</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {superAdminItems.map((item) => (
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
          </>
        )}

        {/* Admin & Management items */}
        {adminItems.length > 0 && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Administration</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {adminItems.map((item) => (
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
                  
                  {/* Finance Dropdown - Only for Admin and Manager */}
                  {user && [UserRole.ADMIN, UserRole.MANAGER].includes(user.role) && (
                    <Collapsible 
                      open={isFinanceOpen} 
                      onOpenChange={setIsFinanceOpen}
                      defaultOpen={isOnFinancePage}
                    >
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton 
                            isActive={isOnFinancePage}
                            tooltip="Finance"
                          >
                            <FileText />
                            <span>Finance</span>
                            <ChevronDown className={`ml-auto h-4 w-4 transition-transform ${isFinanceOpen ? 'rotate-180' : ''}`} />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton
                                isActive={isActive('/finance/cash-book')}
                                onClick={() => handleNavigate('/finance/cash-book')}
                              >
                                <DollarSign className="h-4 w-4" />
                                <span>Cash Book</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton
                                isActive={isActive('/finance/bank-book')}
                                onClick={() => handleNavigate('/finance/bank-book')}
                              >
                                <Landmark className="h-4 w-4" />
                                <span>Bank Book</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}

        {/* Role-specific items */}
        {roleSpecificItems.length > 0 && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Role-specific</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {roleSpecificItems.map((item) => (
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
          </>
        )}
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
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <SidebarMenuButton onClick={handleLogout} className="flex-1">
                <LogOut />
                <span>Logout</span>
              </SidebarMenuButton>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
