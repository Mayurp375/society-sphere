
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Users, TicketCheck, Calendar, Clock, CheckCircle2, Database, Wrench, Calculator, FileText, BellRing, Home } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';

interface DashboardStats {
  totalBranches: number;
  activeClients: number;
  totalUsers: number;
  totalRevenue: number;
  totalSocieties: number;
  totalManagers: number;
  totalMembers: number;
  pendingMaintenance: number;
  pendingPayments: number;
  openTickets: number;
  upcomingEvents: number;
  availableFunds: number;
  scheduledEvents: number;
}

interface RecentActivity {
  id: string;
  title: string;
  description: string;
  time: string;
}

interface Branch {
  id: number;
  name: string;
  client_name: string;
  status: string;
  created_at?: string;
}

interface Payment {
  id: string;
  branch_id: number | null;
  branch_name?: string;
  amount: number;
  payment_date: string;
  payment_status: string;
}

interface Ticket {
  id: string;
  title: string;
  description: string;
  status: string;
  created_at: string;
}

interface Event {
  id: string;
  title: string;
  description: string;
  start_date: string;
  location: string;
}

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalBranches: 0,
    activeClients: 0,
    totalUsers: 0,
    totalRevenue: 0,
    totalSocieties: 0,
    totalManagers: 0,
    totalMembers: 0,
    pendingMaintenance: 0,
    pendingPayments: 0,
    openTickets: 0,
    upcomingEvents: 0,
    availableFunds: 0,
    scheduledEvents: 0
  });
  const [recentBranches, setRecentBranches] = useState<Branch[]>([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        
        // Common stats for all roles
        const { count: ticketsCount } = await supabase
          .from('tickets')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'open');
        
        const { count: eventsCount } = await supabase
          .from('events')
          .select('*', { count: 'exact', head: true })
          .gte('start_date', new Date().toISOString());
        
        // Role-specific data
        if (user.role === UserRole.SUPER_ADMIN) {
          // Super Admin stats
          const { count: branchCount } = await supabase
            .from('branches')
            .select('*', { count: 'exact', head: true });
          
          const { count: activeClientsCount } = await supabase
            .from('branches')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'active');
          
          const { count: userCount } = await supabase
            .from('auth_users')
            .select('*', { count: 'exact', head: true });
          
          const { data: payments } = await supabase
            .from('subscription_payments')
            .select('amount');
          
          const totalRevenue = payments?.reduce((sum, payment) => sum + Number(payment.amount), 0) || 0;
          
          setStats({
            ...stats,
            totalBranches: branchCount || 0,
            activeClients: activeClientsCount || 0,
            totalUsers: userCount || 0,
            totalRevenue: totalRevenue,
            openTickets: ticketsCount || 0,
            upcomingEvents: eventsCount || 0
          });
          
          // Recent branches
          const { data: branches } = await supabase
            .from('branches')
            .select('*')
            .order('id', { ascending: false })
            .limit(3);
          
          setRecentBranches(branches || []);
          
          // Recent payments
          const { data: recentPayments } = await supabase
            .from('subscription_payments')
            .select('*, branches(name)')
            .order('payment_date', { ascending: false })
            .limit(5);
          
          const formattedPayments = recentPayments?.map(payment => ({
            id: payment.id,
            branch_id: payment.branch_id,
            branch_name: payment.branches?.name || 'Unknown Branch',
            amount: payment.amount,
            payment_date: payment.payment_date,
            payment_status: payment.payment_status
          })) || [];
          
          setRecentPayments(formattedPayments);
        } 
        else if (user.role === UserRole.ADMIN) {
          // Admin stats - focus on societies and managers
          const { count: societiesCount } = await supabase
            .from('societies')
            .select('*', { count: 'exact', head: true })
            .eq('branch_id', user.branchId);
          
          const { count: managersCount } = await supabase
            .from('auth_users')
            .select('*', { count: 'exact', head: true })
            .eq('role', 'MANAGER')
            .eq('branch_id', user.branchId);
          
          const { count: membersCount } = await supabase
            .from('society_members')
            .select('*', { count: 'exact', head: true });
          
          setStats({
            ...stats,
            totalSocieties: societiesCount || 0,
            totalManagers: managersCount || 0,
            totalMembers: membersCount || 0,
            openTickets: ticketsCount || 0,
            upcomingEvents: eventsCount || 0
          });
          
          // Fetch recent tickets
          const { data: tickets } = await supabase
            .from('tickets')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(5);
          
          setRecentTickets(tickets || []);
          
          // Fetch upcoming events
          const { data: events } = await supabase
            .from('events')
            .select('*')
            .gte('start_date', new Date().toISOString())
            .order('start_date', { ascending: true })
            .limit(3);
          
          setUpcomingEvents(events || []);
        }
        else if (user.role === UserRole.MANAGER) {
          // Manager stats - focus on maintenance and members
          const { count: membersCount } = await supabase
            .from('society_members')
            .select('*', { count: 'exact', head: true })
            .eq('society_id', user.societyId);
          
          const { count: maintenanceCount } = await supabase
            .from('tickets')
            .select('*', { count: 'exact', head: true })
            .eq('society_id', user.societyId)
            .eq('category', 'maintenance')
            .eq('status', 'open');
          
          setStats({
            ...stats,
            totalMembers: membersCount || 0,
            pendingMaintenance: maintenanceCount || 0,
            openTickets: ticketsCount || 0,
            upcomingEvents: eventsCount || 0
          });
          
          // Fetch recent tickets
          const { data: tickets } = await supabase
            .from('tickets')
            .select('*')
            .eq('society_id', user.societyId)
            .order('created_at', { ascending: false })
            .limit(5);
          
          setRecentTickets(tickets || []);
          
          // Fetch upcoming events
          const { data: events } = await supabase
            .from('events')
            .select('*')
            .eq('society_id', user.societyId)
            .gte('start_date', new Date().toISOString())
            .order('start_date', { ascending: true })
            .limit(3);
          
          setUpcomingEvents(events || []);
        }
        else if (user.role === UserRole.SCT) {
          // SCT stats - focus on funds and events
          const { count: eventsScheduled } = await supabase
            .from('events')
            .select('*', { count: 'exact', head: true })
            .eq('society_id', user.societyId)
            .gte('start_date', new Date().toISOString());
          
          setStats({
            ...stats,
            openTickets: ticketsCount || 0,
            availableFunds: 5000, // Placeholder - would come from a real funds table
            scheduledEvents: eventsScheduled || 0
          });
          
          // Fetch upcoming events
          const { data: events } = await supabase
            .from('events')
            .select('*')
            .eq('society_id', user.societyId)
            .gte('start_date', new Date().toISOString())
            .order('start_date', { ascending: true })
            .limit(5);
          
          setUpcomingEvents(events || []);
        }
        else if (user.role === UserRole.COMMITTEE || user.role === UserRole.MEMBER) {
          // Committee/Member stats - focus on events and maintenance
          const { count: maintenanceCount } = await supabase
            .from('tickets')
            .select('*', { count: 'exact', head: true })
            .eq('society_id', user.societyId)
            .eq('category', 'maintenance')
            .eq('status', 'open');
          
          const { count: eventsScheduled } = await supabase
            .from('events')
            .select('*', { count: 'exact', head: true })
            .eq('society_id', user.societyId)
            .gte('start_date', new Date().toISOString());
          
          setStats({
            ...stats,
            pendingMaintenance: maintenanceCount || 0,
            scheduledEvents: eventsScheduled || 0,
            openTickets: ticketsCount || 0
          });
          
          // Fetch upcoming events
          const { data: events } = await supabase
            .from('events')
            .select('*')
            .eq('society_id', user.societyId)
            .gte('start_date', new Date().toISOString())
            .order('start_date', { ascending: true })
            .limit(3);
          
          setUpcomingEvents(events || []);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        toast.error("Failed to load dashboard data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [user]);
  
  if (!user) return null;
  
  const getStatsCards = () => {
    // Return different stats cards based on user role
    if (user.role === UserRole.SUPER_ADMIN) {
      return [
        { 
          title: 'Total Branches', 
          value: stats.totalBranches.toString(), 
          icon: Building2, 
          color: 'text-blue-500',
          link: '/branches'
        },
        { 
          title: 'Active Clients', 
          value: stats.activeClients.toString(), 
          icon: Users, 
          color: 'text-green-500',
          link: '/branches'
        },
        { 
          title: 'Total Users', 
          value: stats.totalUsers.toString(), 
          icon: Users, 
          color: 'text-purple-500',
          link: '/users'
        },
        { 
          title: 'Revenue', 
          value: `₹${stats.totalRevenue.toLocaleString()}`, 
          icon: Database, 
          color: 'text-amber-500',
          link: '/payments'
        },
      ];
    } else if (user.role === UserRole.ADMIN) {
      return [
        { 
          title: 'Societies', 
          value: stats.totalSocieties.toString(), 
          icon: Home, 
          color: 'text-blue-500',
          link: '/societies'
        },
        { 
          title: 'Managers', 
          value: stats.totalManagers.toString(), 
          icon: Users, 
          color: 'text-green-500',
          link: '/managers'
        },
        { 
          title: 'Members', 
          value: stats.totalMembers.toString(), 
          icon: Users, 
          color: 'text-purple-500',
          link: '/members'
        },
        { 
          title: 'Open Tickets', 
          value: stats.openTickets.toString(), 
          icon: TicketCheck, 
          color: 'text-amber-500',
          link: '/tickets'
        },
      ];
    } else if (user.role === UserRole.MANAGER) {
      return [
        { 
          title: 'Members', 
          value: stats.totalMembers.toString(), 
          icon: Users, 
          color: 'text-blue-500',
          link: '/members'
        },
        { 
          title: 'Maintenance', 
          value: stats.pendingMaintenance.toString(), 
          icon: Wrench, 
          color: 'text-amber-500',
          link: '/maintenance'
        },
        { 
          title: 'Open Tickets', 
          value: stats.openTickets.toString(), 
          icon: TicketCheck, 
          color: 'text-red-500',
          link: '/tickets'
        },
        { 
          title: 'Upcoming Events', 
          value: stats.upcomingEvents.toString(), 
          icon: Calendar, 
          color: 'text-green-500',
          link: '/events'
        },
      ];
    } else if (user.role === UserRole.SCT) {
      return [
        { 
          title: 'Available Funds', 
          value: `₹${stats.availableFunds.toLocaleString()}`, 
          icon: Database, 
          color: 'text-green-500',
          link: '/funds'
        },
        { 
          title: 'Events', 
          value: stats.scheduledEvents.toString(), 
          icon: Calendar, 
          color: 'text-blue-500',
          link: '/events'
        },
        { 
          title: 'Open Tickets', 
          value: stats.openTickets.toString(), 
          icon: TicketCheck, 
          color: 'text-amber-500',
          link: '/tickets'
        },
      ];
    } else if (user.role === UserRole.COMMITTEE) {
      return [
        { 
          title: 'Events', 
          value: stats.scheduledEvents.toString(), 
          icon: Calendar, 
          color: 'text-blue-500',
          link: '/events'
        },
        { 
          title: 'Maintenance Issues', 
          value: stats.pendingMaintenance.toString(), 
          icon: Wrench, 
          color: 'text-amber-500',
          link: '/maintenance'
        },
        { 
          title: 'Emergency Contacts', 
          value: '5', // Placeholder
          icon: BellRing, 
          color: 'text-red-500',
          link: '/emergency'
        },
      ];
    } else {
      // Regular MEMBER
      return [
        { 
          title: 'Upcoming Events', 
          value: stats.scheduledEvents.toString(), 
          icon: Calendar, 
          color: 'text-amber-500', 
          link: '/events' 
        },
        { 
          title: 'Your Tickets', 
          value: stats.openTickets.toString(), 
          icon: TicketCheck, 
          color: 'text-red-500', 
          link: '/tickets' 
        },
        { 
          title: 'Maintenance Issues', 
          value: stats.pendingMaintenance.toString(), 
          icon: Wrench, 
          color: 'text-blue-500', 
          link: '/maintenance' 
        },
        { 
          title: 'Emergency Contacts', 
          value: '5', // Placeholder
          icon: BellRing, 
          color: 'text-red-500',
          link: '/emergency'
        },
      ];
    }
  };
  
  const renderActivitySection = () => {
    if (user.role === UserRole.SUPER_ADMIN) {
      return (
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Recent Payments</CardTitle>
            <CardDescription>
              Last 5 payment transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-start space-x-4 animate-pulse">
                    <div className="mt-1 rounded-full bg-muted p-2 h-8 w-8"></div>
                    <div className="space-y-1 flex-1">
                      <div className="h-4 bg-muted rounded w-2/3"></div>
                      <div className="h-3 bg-muted rounded w-full"></div>
                      <div className="h-3 bg-muted rounded w-1/3"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {recentPayments.length > 0 ? (
                  recentPayments.map((payment) => (
                    <div key={payment.id} className="flex items-start space-x-4">
                      <div className="mt-1 rounded-full bg-green-100 p-1">
                        <Database className="h-4 w-4 text-green-500" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium">
                          ₹{Number(payment.amount).toLocaleString()}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Branch: {payment.branch_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(payment.payment_date).toLocaleDateString()} - 
                          <span className={payment.payment_status === 'completed' ? 'text-green-500 ml-1' : 'text-amber-500 ml-1'}>
                            {payment.payment_status}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-muted-foreground py-4">No recent payments found</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      );
    } else {
      return (
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Upcoming Events</CardTitle>
            <CardDescription>
              Events scheduled in your society
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-start space-x-4 animate-pulse">
                      <div className="mt-1 rounded-full bg-muted p-2 h-8 w-8"></div>
                      <div className="space-y-1 flex-1">
                        <div className="h-4 bg-muted rounded w-2/3"></div>
                        <div className="h-3 bg-muted rounded w-full"></div>
                        <div className="h-3 bg-muted rounded w-1/3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : upcomingEvents.length > 0 ? (
                upcomingEvents.map((event) => (
                  <div key={event.id} className="flex items-start space-x-4">
                    <div className="mt-1 rounded-full bg-amber-100 p-1">
                      <Calendar className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{event.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {event.description.substring(0, 50)}...
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(event.start_date).toLocaleDateString()} - {event.location}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center p-8 text-muted-foreground">
                  No upcoming events found
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      );
    }
  };
  
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Welcome back, {user.name}!</h2>
        <p className="text-muted-foreground">
          Here's an overview of your {user.role.replace('_', ' ').toLowerCase()} dashboard
        </p>
      </div>
      
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <CardTitle className="h-4 bg-muted rounded w-2/3"></CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-7 bg-muted rounded w-1/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {getStatsCards().map((stat, i) => (
            <Link key={i} to={stat.link}>
              <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {stat.title}
                  </CardTitle>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
      
      <div className="grid gap-4 md:grid-cols-2">
        {user.role === UserRole.SUPER_ADMIN ? (
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Branches</CardTitle>
              <CardDescription>
                Last 3 newly added branches
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-start space-x-4 animate-pulse">
                      <div className="mt-1 rounded-full bg-muted p-2 h-8 w-8"></div>
                      <div className="space-y-1 flex-1">
                        <div className="h-4 bg-muted rounded w-2/3"></div>
                        <div className="h-3 bg-muted rounded w-full"></div>
                        <div className="h-3 bg-muted rounded w-1/3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {recentBranches.length > 0 ? (
                    recentBranches.map((branch) => (
                      <div key={branch.id} className="flex items-start space-x-4">
                        <div className="mt-1 rounded-full bg-primary/10 p-1">
                          <Building2 className="h-4 w-4 text-primary" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium">{branch.name}</p>
                          <p className="text-sm text-muted-foreground">
                            Client: {branch.client_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Status: <span className={branch.status === 'active' ? 'text-green-500' : 'text-red-500'}>
                              {branch.status}
                            </span>
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-muted-foreground py-4">No recent branches found</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>
                Latest updates in your society
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="flex items-start space-x-4 animate-pulse">
                        <div className="mt-1 rounded-full bg-muted p-2 h-8 w-8"></div>
                        <div className="space-y-1 flex-1">
                          <div className="h-4 bg-muted rounded w-2/3"></div>
                          <div className="h-3 bg-muted rounded w-full"></div>
                          <div className="h-3 bg-muted rounded w-1/3"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : recentTickets.length > 0 ? (
                  recentTickets.map((ticket) => (
                    <div key={ticket.id} className="flex items-start space-x-4">
                      <div className="mt-1 rounded-full bg-primary/10 p-1">
                        <TicketCheck className="h-4 w-4 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{ticket.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {ticket.description.substring(0, 50)}...
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(ticket.created_at).toLocaleDateString()} - 
                          <span className={ticket.status === 'open' ? 'text-amber-500 ml-1' : 'text-green-500 ml-1'}>
                            {ticket.status}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center p-8 text-muted-foreground">
                    No recent tickets found
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
        
        {renderActivitySection()}
      </div>
    </div>
  );
};

export default Dashboard;
