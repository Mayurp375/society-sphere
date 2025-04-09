import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { 
  Calendar, Clock, Users, Home, FileText, Bell, AlertTriangle, 
  Building2, BarChart, Ticket, CircleDollarSign, TrendingUp
} from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import { Society, SocietyMember, Event } from '@/lib/database.types';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';

// Define Ticket interface to avoid duplicate identifier
interface TicketItem {
  id: string;
  title: string;
  status: string;
  priority: string;
  created_at: string;
  society_id: string;
}

const LoadingSpinner = () => (
  <div className="flex justify-center py-8">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
  </div>
);

const EmptyState = ({ message }: { message: string }) => (
  <div className="py-8 text-center text-muted-foreground">
    {message}
  </div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [branchStats, setBranchStats] = useState({
    activeBranches: 0,
    totalSocieties: 0,
    totalUsers: 0,
    openTickets: 0
  });
  const [branches, setBranches] = useState([]);
  const [payments, setPayments] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loadingContent, setLoadingContent] = useState<React.ReactNode>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setIsLoading(true);
      try {
        if (!user) return;
        
        if (user.role === UserRole.SUPER_ADMIN) {
          await fetchSuperAdminData();
        } else if (user.role === UserRole.ADMIN) {
          await fetchAdminData();
        } else if (user.role === UserRole.MANAGER) {
          await fetchAdminData(); // Reuse admin data fetch for manager
        } else if (user.role === UserRole.SCT || user.role === UserRole.COMMITTEE) {
          await fetchSctCommitteeData();
        } else if (user.role === UserRole.MEMBER) {
          await fetchMemberData();
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        toast({
          title: "Error",
          description: "Failed to load dashboard data",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    // Set appropriate loading content based on user role
    if (user) {
      setLoadingContent(getLoadingContentByRole(user.role));
    }
    
    fetchDashboardData();
  }, [user]);

  // Custom loading content based on user role
  const getLoadingContentByRole = (role: UserRole) => {
    switch (role) {
      case UserRole.SUPER_ADMIN:
        return renderSuperAdminLoadingContent();
      case UserRole.ADMIN:
      case UserRole.MANAGER:
        return renderAdminLoadingContent();
      case UserRole.SCT:
      case UserRole.COMMITTEE:
        return renderSctCommitteeLoadingContent();
      case UserRole.MEMBER:
        return renderMemberLoadingContent();
      default:
        return <LoadingSpinner />;
    }
  };

  // SuperAdmin specific loading content
  const renderSuperAdminLoadingContent = () => (
    <div className="space-y-6 animate-pulse">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 w-24 bg-muted rounded"></div>
              <div className="h-4 w-4 bg-muted rounded-full"></div>
            </CardHeader>
            <CardContent>
              <div className="h-7 w-16 bg-muted rounded mb-2"></div>
              <div className="h-3 w-32 bg-muted-foreground/30 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <div className="h-6 w-32 bg-muted rounded mb-2"></div>
            <div className="h-4 w-48 bg-muted-foreground/30 rounded"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="h-10 bg-muted rounded w-full"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-1">
          <CardHeader>
            <div className="h-6 w-32 bg-muted rounded mb-2"></div>
            <div className="h-4 w-48 bg-muted-foreground/30 rounded"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="h-10 bg-muted rounded w-full"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <div className="h-6 w-24 bg-muted rounded mb-2"></div>
          <div className="h-4 w-40 bg-muted-foreground/30 rounded"></div>
        </CardHeader>
        <CardContent className="h-80">
          <div className="w-full h-full bg-muted-foreground/10 rounded flex items-center justify-center">
            <TrendingUp className="h-12 w-12 text-muted-foreground/30" />
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Admin and Manager loading content
  const renderAdminLoadingContent = () => (
    <div className="space-y-6 animate-pulse">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 w-24 bg-muted rounded"></div>
              <div className="h-4 w-4 bg-muted rounded-full"></div>
            </CardHeader>
            <CardContent>
              <div className="h-7 w-16 bg-muted rounded mb-2"></div>
              <div className="h-3 w-32 bg-muted-foreground/30 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <div className="h-6 w-32 bg-muted rounded mb-2"></div>
            <div className="h-4 w-48 bg-muted-foreground/30 rounded"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="h-10 bg-muted rounded w-full"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-1">
          <CardHeader>
            <div className="h-6 w-32 bg-muted rounded mb-2"></div>
            <div className="h-4 w-48 bg-muted-foreground/30 rounded"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="h-10 bg-muted rounded w-full"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // SCT/Committee loading content
  const renderSctCommitteeLoadingContent = () => (
    <div className="space-y-6 animate-pulse">
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <div className="h-6 w-32 bg-muted rounded mb-2"></div>
            <div className="h-4 w-48 bg-muted-foreground/30 rounded"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="h-10 bg-muted rounded w-full"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-1">
          <CardHeader>
            <div className="h-6 w-32 bg-muted rounded mb-2"></div>
            <div className="h-4 w-48 bg-muted-foreground/30 rounded"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="h-10 bg-muted rounded w-full"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // Member loading content
  const renderMemberLoadingContent = () => (
    <div className="space-y-6 animate-pulse">
      <Card>
        <CardHeader>
          <div className="h-6 w-32 bg-muted rounded mb-2"></div>
          <div className="h-4 w-48 bg-muted-foreground/30 rounded"></div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="h-10 bg-muted rounded w-full"></div>
            <div className="h-10 bg-muted rounded w-full"></div>
            <div className="h-10 bg-muted rounded w-full"></div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <div className="h-6 w-32 bg-muted rounded mb-2"></div>
          <div className="h-4 w-48 bg-muted-foreground/30 rounded"></div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="h-10 bg-muted rounded w-full"></div>
            <div className="h-10 bg-muted rounded w-full"></div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const fetchSuperAdminData = async () => {
    const { data: activeBranchesData, error: activeBranchesError } = await supabase
      .from('branches')
      .select('id')
      .eq('status', 'active');
    
    const { data: societiesData, error: societiesError } = await supabase
      .from('societies')
      .select('id');
    
    const { data: usersData, error: usersError } = await supabase
      .from('auth_users')
      .select('id');
    
    const { data: openTicketsData, error: ticketsError } = await supabase
      .from('tickets')
      .select('id')
      .in('status', ['open', 'in_progress']);
    
    const { data: branchesData, error: branchesError } = await supabase
      .from('branches')
      .select('*')
      .order('id', { ascending: false })
      .limit(5);
    
    const { data: paymentsData, error: paymentsError } = await supabase
      .from('subscription_payments')
      .select('*, branches(name)')
      .order('payment_date', { ascending: false })
      .limit(5);
    
    if (activeBranchesData && societiesData && usersData && openTicketsData) {
      setBranchStats({
        activeBranches: activeBranchesData.length,
        totalSocieties: societiesData.length,
        totalUsers: usersData.length,
        openTickets: openTicketsData.length
      });
    }
    
    if (branchesData) setBranches(branchesData);
    if (paymentsData) setPayments(paymentsData);
  };

  const fetchAdminData = async () => {
    if (!user?.branchId) return;

    let societiesQuery = supabase.from('societies')
      .select('*')
      .eq('branch_id', user.branchId)
      .eq('status', 'active');
    
    const { data: societiesData, error: societiesError } = await societiesQuery;
    
    if (societiesError) throw societiesError;
    setSocieties(societiesData || []);
    
    const societyIds = societiesData?.map(society => society.id) || [];
    
    if (societyIds.length > 0) {
      let membersQuery = supabase.from('society_members').select('*').eq('status', 'active');
      
      membersQuery = membersQuery.in('society_id', societyIds);
      
      const { data: membersData, error: membersError } = await membersQuery.limit(10);
      
      if (membersError) throw membersError;
      setMembers(membersData || []);
    }
    
    let eventsQuery = supabase.from('events')
      .select('*')
      .gte('start_date', new Date().toISOString())
      .order('start_date', { ascending: true });
    
    if (societyIds.length > 0) {
      eventsQuery = eventsQuery.in('society_id', societyIds);
    }
    
    const { data: eventsData, error: eventsError } = await eventsQuery.limit(5);
    
    if (eventsError) throw eventsError;
    setEvents(eventsData || []);
    
    let ticketsQuery = supabase.from('tickets')
      .select('*')
      .in('status', ['open', 'in_progress'])
      .order('created_at', { ascending: false });
    
    if (societyIds.length > 0) {
      ticketsQuery = ticketsQuery.in('society_id', societyIds);
    }
    
    const { data: ticketsData, error: ticketsError } = await ticketsQuery.limit(5);
    
    if (ticketsError) throw ticketsError;
    setTickets(ticketsData || []);
  };

  const fetchSctCommitteeData = async () => {
    if (!user?.societyId) return;

    let societiesQuery = supabase.from('societies')
      .select('*')
      .eq('id', user.societyId)
      .eq('status', 'active');
    
    const { data: societiesData, error: societiesError } = await societiesQuery;
    
    if (societiesError) throw societiesError;
    setSocieties(societiesData || []);
    
    let membersQuery = supabase.from('society_members')
      .select('*')
      .eq('society_id', user.societyId)
      .eq('status', 'active');
      
    const { data: membersData, error: membersError } = await membersQuery.limit(10);
    
    if (membersError) throw membersError;
    setMembers(membersData || []);
    
    let eventsQuery = supabase.from('events')
      .select('*')
      .eq('society_id', user.societyId)
      .gte('start_date', new Date().toISOString())
      .order('start_date', { ascending: true });
    
    const { data: eventsData, error: eventsError } = await eventsQuery.limit(5);
    
    if (eventsError) throw eventsError;
    setEvents(eventsData || []);
    
    let ticketsQuery = supabase.from('tickets')
      .select('*')
      .eq('society_id', user.societyId)
      .in('status', ['open', 'in_progress'])
      .order('created_at', { ascending: false });
    
    const { data: ticketsData, error: ticketsError } = await ticketsQuery.limit(5);
    
    if (ticketsError) throw ticketsError;
    setTickets(ticketsData || []);
  };

  const fetchMemberData = async () => {
    if (!user?.societyId) return;

    let eventsQuery = supabase.from('events')
      .select('*')
      .eq('society_id', user.societyId)
      .gte('start_date', new Date().toISOString())
      .order('start_date', { ascending: true });
    
    const { data: eventsData, error: eventsError } = await eventsQuery.limit(5);
    
    if (eventsError) throw eventsError;
    setEvents(eventsData || []);
    
    let ticketsQuery = supabase.from('tickets')
      .select('*')
      .eq('society_id', user.societyId)
      .in('status', ['open', 'in_progress'])
      .order('created_at', { ascending: false });
    
    const { data: ticketsData, error: ticketsError } = await ticketsQuery.limit(5);
    
    if (ticketsError) throw ticketsError;
    setTickets(ticketsData || []);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getTimeAgo = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high':
        return 'text-red-500';
      case 'medium':
        return 'text-orange-500';
      case 'low':
        return 'text-green-500';
      default:
        return 'text-gray-500';
    }
  };

  const renderDashboardContent = () => {
    if (!user) return null;

    switch (user.role) {
      case UserRole.SUPER_ADMIN:
        return renderSuperAdminDashboard();
      case UserRole.ADMIN:
        return renderAdminDashboard();
      case UserRole.MANAGER:
        return renderAdminDashboard(); // Reuse admin dashboard for manager
      case UserRole.SCT:
      case UserRole.COMMITTEE:
        return renderSctCommitteeDashboard();
      case UserRole.MEMBER:
        return renderMemberDashboard();
      default:
        return null;
    }
  };

  const renderSuperAdminDashboard = () => (
    <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="space-y-4">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="branches">Branches</TabsTrigger>
        <TabsTrigger value="payments">Payments</TabsTrigger>
      </TabsList>
      
      <TabsContent value="overview" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Active Branches
              </CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{branchStats.activeBranches}</div>
              <p className="text-xs text-muted-foreground">
                Currently active branches
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Societies
              </CardTitle>
              <Home className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{branchStats.totalSocieties}</div>
              <p className="text-xs text-muted-foreground">
                Societies across all branches
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Users
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{branchStats.totalUsers}</div>
              <p className="text-xs text-muted-foreground">
                Registered users in the system
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Open Tickets
              </CardTitle>
              <Ticket className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{branchStats.openTickets}</div>
              <p className="text-xs text-muted-foreground">
                Tickets requiring attention
              </p>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Branches</CardTitle>
              <CardDescription>
                Recently added branches
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : branches.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Branch ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {branches.map((branch: any) => (
                      <TableRow key={branch.id}>
                        <TableCell>{branch.id}</TableCell>
                        <TableCell>{branch.name}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            branch.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {branch.status}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="No branches found" />
              )}
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/branches')}
                >
                  View All Branches
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Payment Activity</CardTitle>
              <CardDescription>
                Recent branch payments
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : payments.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Branch</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment: any) => (
                      <TableRow key={payment.id}>
                        <TableCell>{payment.branches?.name || 'Unknown'}</TableCell>
                        <TableCell>₹{payment.amount}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            payment.payment_status === 'paid' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {payment.payment_status}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="No payment activity" />
              )}
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/payments')}
                >
                  View All Payments
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>User Growth</CardTitle>
            <CardDescription>
              New users over time
            </CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <div className="flex h-full items-center justify-center">
              <div className="flex flex-col items-center gap-2">
                <TrendingUp className="h-8 w-8 text-primary/70" />
                <p className="text-sm text-muted-foreground">User growth visualization will appear here</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
      
      <TabsContent value="branches" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>All Branches</CardTitle>
            <CardDescription>
              Overview of all branches in the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner />
            ) : branches.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Branch ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {branches.map((branch: any) => (
                    <TableRow key={branch.id}>
                      <TableCell>{branch.id}</TableCell>
                      <TableCell className="font-medium">{branch.name}</TableCell>
                      <TableCell>{branch.client_name || 'N/A'}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          branch.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {branch.status}
                        </span>
                      </TableCell>
                      <TableCell>{branch.expiry_date ? formatDate(branch.expiry_date) : 'N/A'}</TableCell>
                      <TableCell>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => navigate(`/branches/${branch.id}`)}
                        >
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState message="No branches found" />
            )}
            <div className="mt-4">
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={() => navigate('/branches')}
              >
                Manage Branches
              </Button>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
      
      <TabsContent value="payments" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
            <CardDescription>
              Recent payments from all branches
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner />
            ) : payments.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Branch</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Valid Until</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment: any) => (
                    <TableRow key={payment.id}>
                      <TableCell>{formatDate(payment.payment_date)}</TableCell>
                      <TableCell>{payment.branches?.name || `Branch ${payment.branch_id}`}</TableCell>
                      <TableCell className="font-medium">₹{payment.amount}</TableCell>
                      <TableCell>{payment.payment_method || 'N/A'}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          payment.payment_status === 'paid' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {payment.payment_status}
                        </span>
                      </TableCell>
                      <TableCell>{formatDate(payment.valid_until)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState message="No payment history found" />
            )}
            <div className="mt-4">
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={() => navigate('/payments')}
              >
                View All Payments
              </Button>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );

  const renderAdminDashboard = () => (
    <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="space-y-4">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="societies">Societies</TabsTrigger>
        <TabsTrigger value="events">Events</TabsTrigger>
        <TabsTrigger value="tickets">Tickets</TabsTrigger>
      </TabsList>
      
      <TabsContent value="overview" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Societies
              </CardTitle>
              <Home className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{societies.length}</div>
              <p className="text-xs text-muted-foreground">
                {user?.branchId ? `Societies in branch ${user.branchId}` : 'Active societies'}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Members
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{members.length}</div>
              <p className="text-xs text-muted-foreground">
                Active society members
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
