import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { 
  Calendar, Clock, Users, Home, FileText, Bell, AlertTriangle, 
  Building2, BarChart, Ticket, CircleDollarSign, TrendingUp
} from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import { Society, SocietyMember, Event, Ticket } from '@/lib/database.types';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';

const LoadingSpinner = () => (
  <div className="flex justify-center py-8">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
  </div>
);

const EmptyState = ({ message }) => (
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
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [branchStats, setBranchStats] = useState({
    activeBranches: 0,
    totalSocieties: 0,
    totalUsers: 0,
    openTickets: 0
  });
  const [branches, setBranches] = useState([]);
  const [payments, setPayments] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');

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
          await fetchManagerData();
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
    
    fetchDashboardData();
  }, [user]);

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

  const fetchManagerData = async () => {
    if (!user?.societyId) return;

    let societiesQuery = supabase.from('societies')
      .select('*')
      .eq('manager_id', user.id)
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
        return renderManagerDashboard();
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
                    {branches.map((branch) => (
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
                    {payments.map((payment) => (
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
                  {branches.map((branch) => (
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
                  {payments.map((payment) => (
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
                Open Tickets
              </CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tickets.length}</div>
              <p className="text-xs text-muted-foreground">
                Tickets requiring attention
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Finance Status
              </CardTitle>
              <CircleDollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹0</div>
              <p className="text-xs text-muted-foreground">
                Total maintenance collected
              </p>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Finance Status</CardTitle>
              <CardDescription>
                AMC indicators for societies
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : societies.length > 0 ? (
                <div className="space-y-4">
                  {societies.slice(0, 3).map((society) => (
                    <div key={society.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="mr-4 rounded-full bg-primary/10 p-2">
                          <Home className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{society.name}</p>
                          <p className="text-xs text-muted-foreground">{society.address}</p>
                        </div>
                      </div>
                      <div className="flex items-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                          Pending
                        </span>
                      </div>
                    </div>
                  ))}
                  <Button 
                    variant="outline" 
                    className="w-full" 
                    onClick={() => navigate('/finance')}
                  >
                    View Finance Details
                  </Button>
                </div>
              ) : (
                <EmptyState message="No finance data available" />
              )}
            </CardContent>
          </Card>
          
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Tickets</CardTitle>
              <CardDescription>
                Latest support tickets
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : tickets.length > 0 ? (
                <div className="space-y-4">
                  {tickets.slice(0, 3).map((ticket) => (
                    <div key={ticket.id} className="flex items-center">
                      <div className="mr-4 rounded-full bg-primary/10 p-2">
                        <FileText className="h-4 w-4 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">
                          {ticket.title}
                        </p>
                        <p className="text-xs">
                          <span className={getPriorityColor(ticket.priority)}>
                            {ticket.priority.toUpperCase()}
                          </span>
                          {' · '}
                          <span className="text-muted-foreground">
                            {ticket.created_at ? getTimeAgo(ticket.created_at) : 'Recently'}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))}
                  <Button 
                    variant="outline" 
                    className="w-full" 
                    onClick={() => navigate('/tickets')}
                  >
                    View All Tickets
                  </Button>
                </div>
              ) : (
                <EmptyState message="No open tickets" />
              )}
            </CardContent>
          </Card>
        </div>
      </TabsContent>
      
      <TabsContent value="societies" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Societies</CardTitle>
            <CardDescription>
              Societies in your branch
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner />
            ) : societies.length > 0 ? (
              <div className="space-y-4">
                {societies.map((society) => (
                  <div key={society.id} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="mr-4 rounded-full bg-primary/10 p-2">
                        <Home className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{society.name}</p>
                        <p className="text-xs text-muted-foreground">{society.address}</p>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => navigate(`/societies/${society.id}`)}
                    >
                      View
                    </Button>
                  </div>
                ))}
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/societies')}
                >
                  Manage Societies
                </Button>
              </div>
            ) : (
              <EmptyState message="No societies found" />
            )}
          </CardContent>
        </Card>
      </TabsContent>
      
      <TabsContent value="events" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Events</CardTitle>
            <CardDescription>
              Events scheduled for your branch
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner />
            ) : events.length > 0 ? (
              <div className="space-y-4">
                {events.slice(0, 3).map((event) => (
                  <div key={event.id} className="flex items-center">
                    <div className="mr-4 rounded-full bg-primary/10 p-2">
                      <Calendar className="h-4 w-4 text-primary" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {event.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {event.start_date ? formatDate(event.start_date) : 'N/A'}
                      </p>
                    </div>
                  </div>
                ))}
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/events')}
                >
                  View All Events
                </Button>
              </div>
            ) : (
              <EmptyState message="No upcoming events" />
            )}
          </CardContent>
        </Card>
      </TabsContent>
      
      <TabsContent value="tickets" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Open Tickets</CardTitle>
            <CardDescription>
              Tickets requiring attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner />
            ) : tickets.length > 0 ? (
              <div className="space-y-4">
                {tickets.slice(0, 3).map((ticket) => (
                  <div key={ticket.id} className="flex items-center">
                    <div className="mr-4 rounded-full bg-primary/10 p-2">
                      <AlertTriangle className="h-4 w-4 text-primary" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {ticket.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {ticket.created_at ? getTimeAgo(ticket.created_at) : 'Recently'}
                      </p>
                    </div>
                  </div>
                ))}
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/tickets')}
                >
                  View All Tickets
                </Button>
              </div>
            ) : (
              <EmptyState message="No open tickets" />
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );

  return (
    <PageLayout title="Dashboard" description="Welcome to your dashboard">
      <div className="container mx-auto py-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-96">
            <LoadingSpinner />
          </div>
        ) : (
          renderDashboardContent()
        )}
      </div>
    </PageLayout>
  );
};

export default Dashboard;
