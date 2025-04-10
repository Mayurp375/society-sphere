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
import { Skeleton } from '@/components/ui/skeleton';

interface TicketItem {
  id: string;
  title: string;
  status: string;
  priority: string;
  created_at: string;
  society_id: string;
}

interface BranchStatsData {
  activeBranches: number;
  totalSocieties: number;
  totalUsers: number;
  openTickets: number;
}

interface PaymentData {
  id: string;
  amount: number;
  payment_status: string;
  branches?: {
    name: string;
  };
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
  const [branchStats, setBranchStats] = useState<BranchStatsData>({
    activeBranches: 0,
    totalSocieties: 0,
    totalUsers: 0,
    openTickets: 0
  });
  const [branches, setBranches] = useState<any[]>([]);
  const [payments, setPayments] = useState<PaymentData[]>([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loadingContent, setLoadingContent] = useState<React.ReactNode>(null);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      if (user?.role === UserRole.SUPER_ADMIN) {
        await fetchSuperAdminData();
      } else if (user?.role === UserRole.ADMIN) {
        await fetchAdminData();
      } else if (user?.role === UserRole.MANAGER) {
        await fetchManagerData();
      } else if (user?.role === UserRole.SCT || user?.role === UserRole.COMMITTEE) {
        await fetchSctCommitteeData();
      } else if (user?.role === UserRole.MEMBER) {
        await fetchMemberData();
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  useEffect(() => {
    setLoadingContent(getLoadingContentByRole(user?.role));
  }, [user]);

  const getLoadingContentByRole = (role: UserRole | undefined) => {
    switch (role) {
      case UserRole.SUPER_ADMIN:
        return (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {Array(4).fill(null).map((_, i) => (
                <Card key={`skeleton-card-${i}`} className="animate-pulse">
                  <CardHeader>
                    <CardTitle><Skeleton className="h-6 w-24" /></CardTitle>
                    <CardDescription><Skeleton className="h-4 w-32" /></CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-4 w-24 mt-2" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {Array(2).fill(null).map((_, i) => (
                <Card key={`skeleton-table-${i}`} className="animate-pulse">
                  <CardHeader>
                    <CardTitle><Skeleton className="h-6 w-32" /></CardTitle>
                    <CardDescription><Skeleton className="h-4 w-48" /></CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {Array(2).fill(null).map((_, j) => (
                            <TableHead key={`skeleton-table-head-${j}`}><Skeleton className="h-4 w-20" /></TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {Array(3).fill(null).map((_, j) => (
                          <TableRow key={`skeleton-table-row-${j}`}>
                            {Array(2).fill(null).map((_, k) => (
                              <TableCell key={`skeleton-table-cell-${k}`}><Skeleton className="h-4 w-24" /></TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        );
      case UserRole.ADMIN:
        return (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {Array(2).fill(null).map((_, i) => (
                <Card key={`skeleton-card-${i}`} className="animate-pulse">
                  <CardHeader>
                    <CardTitle><Skeleton className="h-6 w-24" /></CardTitle>
                    <CardDescription><Skeleton className="h-4 w-32" /></CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-4 w-24 mt-2" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {Array(2).fill(null).map((_, i) => (
                <Card key={`skeleton-table-${i}`} className="animate-pulse">
                  <CardHeader>
                    <CardTitle><Skeleton className="h-6 w-32" /></CardTitle>
                    <CardDescription><Skeleton className="h-4 w-48" /></CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {Array(3).fill(null).map((_, j) => (
                            <TableHead key={`skeleton-table-head-${j}`}><Skeleton className="h-4 w-20" /></TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {Array(3).fill(null).map((_, j) => (
                          <TableRow key={`skeleton-table-row-${j}`}>
                            {Array(3).fill(null).map((_, k) => (
                              <TableCell key={`skeleton-table-cell-${k}`}><Skeleton className="h-4 w-24" /></TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        );
      case UserRole.MANAGER:
        return (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array(3).fill(null).map((_, i) => (
                <Card key={`skeleton-card-${i}`} className="animate-pulse">
                  <CardHeader>
                    <CardTitle><Skeleton className="h-6 w-24" /></CardTitle>
                    <CardDescription><Skeleton className="h-4 w-32" /></CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-4 w-24 mt-2" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card className="animate-pulse">
              <CardHeader>
                <CardTitle><Skeleton className="h-6 w-32" /></CardTitle>
                <CardDescription><Skeleton className="h-4 w-48" /></CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      {Array(4).fill(null).map((_, j) => (
                        <TableHead key={`skeleton-table-head-${j}`}><Skeleton className="h-4 w-20" /></TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Array(3).fill(null).map((_, j) => (
                      <TableRow key={`skeleton-table-row-${j}`}>
                        {Array(4).fill(null).map((_, k) => (
                          <TableCell key={`skeleton-table-cell-${k}`}><Skeleton className="h-4 w-24" /></TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        );
      case UserRole.SCT:
      case UserRole.COMMITTEE:
        return (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array(2).fill(null).map((_, i) => (
                <Card key={`skeleton-card-${i}`} className="animate-pulse">
                  <CardHeader>
                    <CardTitle><Skeleton className="h-6 w-24" /></CardTitle>
                    <CardDescription><Skeleton className="h-4 w-32" /></CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-4 w-24 mt-2" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card className="animate-pulse">
              <CardHeader>
                <CardTitle><Skeleton className="h-6 w-32" /></CardTitle>
                <CardDescription><Skeleton className="h-4 w-48" /></CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      {Array(4).fill(null).map((_, j) => (
                        <TableHead key={`skeleton-table-head-${j}`}><Skeleton className="h-4 w-20" /></TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Array(3).fill(null).map((_, j) => (
                      <TableRow key={`skeleton-table-row-${j}`}>
                        {Array(4).fill(null).map((_, k) => (
                          <TableCell key={`skeleton-table-cell-${k}`}><Skeleton className="h-4 w-24" /></TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        );
      case UserRole.MEMBER:
        return (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array(1).fill(null).map((_, i) => (
                <Card key={`skeleton-card-${i}`} className="animate-pulse">
                  <CardHeader>
                    <CardTitle><Skeleton className="h-6 w-24" /></CardTitle>
                    <CardDescription><Skeleton className="h-4 w-32" /></CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-4 w-24 mt-2" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card className="animate-pulse">
              <CardHeader>
                <CardTitle><Skeleton className="h-6 w-32" /></CardTitle>
                <CardDescription><Skeleton className="h-4 w-48" /></CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      {Array(4).fill(null).map((_, j) => (
                        <TableHead key={`skeleton-table-head-${j}`}><Skeleton className="h-4 w-20" /></TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Array(3).fill(null).map((_, j) => (
                      <TableRow key={`skeleton-table-row-${j}`}>
                        {Array(4).fill(null).map((_, k) => (
                          <TableCell key={`skeleton-table-cell-${k}`}><Skeleton className="h-4 w-24" /></TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        );
      default:
        return <p>Loading...</p>;
    }
  };

  const fetchSuperAdminData = async () => {
    setIsLoading(true);
    try {
      const { data: branchesData, error: branchesError } = await supabase
        .from('branches')
        .select('*')
        .limit(5);

      if (branchesError) {
        throw branchesError;
      }

      setBranches(branchesData || []);

      const { data: paymentsData, error: paymentsError } = await supabase
        .from('subscription_payments')
        .select('*, branches(name)')
        .limit(5);

      if (paymentsError) {
        throw paymentsError;
      }

      setPayments(paymentsData || []);

      const { count: activeBranchesCount, error: activeBranchesError } = await supabase
        .from('branches')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active');
        
      const { count: societiesCount, error: societiesError } = await supabase
        .from('societies')
        .select('*', { count: 'exact', head: true });
      
      const { count: usersCount, error: usersError } = await supabase
        .from('auth_users')
        .select('*', { count: 'exact', head: true });
      
      const { count: openTicketsCount, error: openTicketsError } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'open');

      if (activeBranchesError || societiesError || usersError || openTicketsError) {
        throw new Error("Error fetching dashboard statistics");
      }

      setBranchStats({
        activeBranches: activeBranchesCount || 0,
        totalSocieties: societiesCount || 0,
        totalUsers: usersCount || 0,
        openTickets: openTicketsCount || 0
      });
      
    } catch (error: any) {
      console.error("Error fetching super admin data:", error);
      toast({
        title: "Error",
        description: `Failed to fetch data: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      const { data: societiesData, error: societiesError } = await supabase
        .from('societies')
        .select('*, branches(name)')
        .eq('branch_id', user?.branchId);

      if (societiesError) {
        throw societiesError;
      }

      const { data: membersData, error: membersError } = await supabase
        .from('society_members')
        .select('*, societies(name)')
        .eq('branch_id', user?.branchId);

      if (membersError) {
        throw membersError;
      }

      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .eq('branch_id', user?.branchId)
        .limit(5);

      if (eventsError) {
        throw eventsError;
      }

      const { data: ticketsData, error: ticketsError } = await supabase
        .from('tickets')
        .select('*')
        .eq('branch_id', user?.branchId)
        .limit(5);

      if (ticketsError) {
        throw ticketsError;
      }

      setSocieties(societiesData || []);
      setMembers(membersData || []);
      setEvents(eventsData || []);
      setTickets(ticketsData || []);
    } catch (error: any) {
      console.error("Error fetching admin data:", error);
      toast({
        title: "Error",
        description: `Failed to fetch data: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchManagerData = async () => {
    setIsLoading(true);
    try {
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .eq('manager_id', user?.id)
        .limit(5);

      if (eventsError) {
        throw eventsError;
      }

      const { data: ticketsData, error: ticketsError } = await supabase
        .from('tickets')
        .select('*')
        .eq('assignee_id', user?.id)
        .limit(5);

      if (ticketsError) {
        throw ticketsError;
      }

      setEvents(eventsData || []);
      setTickets(ticketsData || []);
    } catch (error: any) {
      console.error("Error fetching manager data:", error);
      toast({
        title: "Error",
        description: `Failed to fetch data: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSctCommitteeData = async () => {
    setIsLoading(true);
    try {
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .eq('society_id', user?.societyId)
        .limit(5);

      if (eventsError) {
        throw eventsError;
      }

      const { data: ticketsData, error: ticketsError } = await supabase
        .from('tickets')
        .select('*')
        .eq('society_id', user?.societyId)
        .limit(5);

      if (ticketsError) {
        throw ticketsError;
      }

      setEvents(eventsData || []);
      setTickets(ticketsData || []);
    } catch (error: any) {
      console.error("Error fetching SCT/Committee data:", error);
      toast({
        title: "Error",
        description: `Failed to fetch data: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMemberData = async () => {
    setIsLoading(true);
    try {
      const { data: ticketsData, error: ticketsError } = await supabase
        .from('tickets')
        .select('*')
        .eq('creator_id', user?.id)
        .limit(5);

      if (ticketsError) {
        throw ticketsError;
      }

      setTickets(ticketsData || []);
    } catch (error: any) {
      console.error("Error fetching member data:", error);
      toast({
        title: "Error",
        description: `Failed to fetch data: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string): string => {
    try {
      return formatDistanceToNow(new Date(dateString), {
        addSuffix: true,
      });
    } catch (error) {
      console.error("Error formatting date:", error);
      return 'N/A';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const renderDashboardContent = () => {
    if (!user) {
      return <p>Please log in to view the dashboard.</p>;
    }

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
        return <p>Unauthorized access.</p>;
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
          <Card className="h-[2.5cm] w-[4cm]">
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
          
          <Card className="h-[2.5cm] w-[4cm]">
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
          
          <Card className="h-[2.5cm] w-[4cm]">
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
          
          <Card className="h-[2.5cm] w-[4cm]">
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
                      <TableHead>Name</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {branches.slice(0, 5).map((branch: any) => (
                      <TableRow key={branch.id}>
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
                    {payments.map((payment: PaymentData) => (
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
      </TabsContent>
      
      <TabsContent value="branches">
        <div>
          <h2>Branches Content</h2>
        </div>
      </TabsContent>
      
      <TabsContent value="payments">
        <div>
          <h2>Payments Content</h2>
        </div>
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
          <Card className="h-[2.5cm] w-[4cm]">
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
          
          <Card className="h-[2.5cm] w-[4cm]">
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
        </div>
        
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Societies</CardTitle>
              <CardDescription>
                Recently added societies
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : societies.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assign Manager</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {societies.map((society: any) => (
                      <TableRow key={society.id}>
                        <TableCell className="font-medium">{society.name}</TableCell>
                        <TableCell>{society.address || 'N/A'}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            society.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {society.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                          >
                            Assign
                          </Button>
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => navigate(`/societies/${society.id}`)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="No societies found" />
              )}
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/societies')}
                >
                  Manage Societies
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Members</CardTitle>
              <CardDescription>
                Recently added members
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : members.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Society</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((member: any) => (
                      <TableRow key={member.id}>
                        <TableCell>{member.name || member.user_id}</TableCell>
                        <TableCell>{member.societies?.name || 'N/A'}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            member.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {member.status || 'N/A'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => navigate(`/members/${member.id}`)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="No members found" />
              )}
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/members')}
                >
                  Manage Members
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>
      
      <TabsContent value="societies">
        <div>
          <h2>Societies Content</h2>
        </div>
      </TabsContent>
      
      <TabsContent value="events">
        <div>
          <h2>Events Content</h2>
        </div>
      </TabsContent>
      
      <TabsContent value="tickets">
        <div>
          <h2>Tickets Content</h2>
        </div>
      </TabsContent>
    </Tabs>
  );

  const renderManagerDashboard = () => (
    <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="space-y-4">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="events">Events</TabsTrigger>
        <TabsTrigger value="tickets">Tickets</TabsTrigger>
      </TabsList>
      
      <TabsContent value="overview" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="h-[2.5cm] w-[4cm]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Events
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{events.length}</div>
              <p className="text-xs text-muted-foreground">
                Upcoming events
              </p>
            </CardContent>
          </Card>
          
          <Card className="h-[2.5cm] w-[4cm]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Tickets
              </CardTitle>
              <Ticket className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tickets.length}</div>
              <p className="text-xs text-muted-foreground">
                Tickets assigned to you
              </p>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Events</CardTitle>
              <CardDescription>
                Recently added events
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : events.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events.map((event: any) => (
                      <TableRow key={event.id}>
                        <TableCell>{event.name}</TableCell>
                        <TableCell>{event.date}</TableCell>
                        <TableCell>{event.time}</TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => navigate(`/events/${event.id}`)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="No events found" />
              )}
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/events')}
                >
                  View All Events
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Tickets</CardTitle>
              <CardDescription>
                Recently assigned tickets
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : tickets.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Created At</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tickets.map((ticket: TicketItem) => (
                      <TableRow key={ticket.id}>
                        <TableCell>{ticket.title}</TableCell>
                        <TableCell>{ticket.status}</TableCell>
                        <TableCell>{ticket.priority}</TableCell>
                        <TableCell>{formatDate(ticket.created_at)}</TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => navigate(`/tickets/${ticket.id}`)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="No tickets found" />
              )}
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/tickets')}
                >
                  View All Tickets
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>
      
      <TabsContent value="events">
        <div>
          <h2>Events Content</h2>
        </div>
      </TabsContent>
      
      <TabsContent value="tickets">
        <div>
          <h2>Tickets Content</h2>
        </div>
      </TabsContent>
    </Tabs>
  );

  const renderSctCommitteeDashboard = () => (
    <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="space-y-4">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="events">Events</TabsTrigger>
        <TabsTrigger value="tickets">Tickets</TabsTrigger>
      </TabsList>
      
      <TabsContent value="overview" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="h-[2.5cm] w-[4cm]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Events
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{events.length}</div>
              <p className="text-xs text-muted-foreground">
                Upcoming events
              </p>
            </CardContent>
          </Card>
          
          <Card className="h-[2.5cm] w-[4cm]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Tickets
              </CardTitle>
              <Ticket className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tickets.length}</div>
              <p className="text-xs text-muted-foreground">
                Tickets assigned to you
              </p>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Events</CardTitle>
              <CardDescription>
                Recently added events
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : events.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events.map((event: any) => (
                      <TableRow key={event.id}>
                        <TableCell>{event.name}</TableCell>
                        <TableCell>{event.date}</TableCell>
                        <TableCell>{event.time}</TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => navigate(`/events/${event.id}`)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="No events found" />
              )}
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/events')}
                >
                  View All Events
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Tickets</CardTitle>
              <CardDescription>
                Recently assigned tickets
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : tickets.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Created At</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tickets.map((ticket: TicketItem) => (
                      <TableRow key={ticket.id}>
                        <TableCell>{ticket.title}</TableCell>
                        <TableCell>{ticket.status}</TableCell>
                        <TableCell>{ticket.priority}</TableCell>
                        <TableCell>{formatDate(ticket.created_at)}</TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => navigate(`/tickets/${ticket.id}`)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="No tickets found" />
              )}
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/tickets')}
                >
                  View All Tickets
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>
      
      <TabsContent value="events">
        <div>
          <h2>Events Content</h2>
        </div>
      </TabsContent>
      
      <TabsContent value="tickets">
        <div>
          <h2>Tickets Content</h2>
        </div>
      </TabsContent>
    </Tabs>
  );

  const renderMemberDashboard = () => (
    <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="space-y-4">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="tickets">Tickets</TabsTrigger>
      </TabsList>
      
      <TabsContent value="overview" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="h-[2.5cm] w-[4cm]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Tickets
              </CardTitle>
              <Ticket className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tickets.length}</div>
              <p className="text-xs text-muted-foreground">
                Tickets assigned to you
              </p>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Recent Tickets</CardTitle>
              <CardDescription>
                Recently assigned tickets
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner />
              ) : tickets.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Created At</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tickets.map((ticket: TicketItem) => (
                      <TableRow key={ticket.id}>
                        <TableCell>{ticket.title}</TableCell>
                        <TableCell>{ticket.status}</TableCell>
                        <TableCell>{ticket.priority}</TableCell>
                        <TableCell>{formatDate(ticket.created_at)}</TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => navigate(`/tickets/${ticket.id}`)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="No tickets found" />
              )}
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/tickets')}
                >
                  View All Tickets
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>
      
      <TabsContent value="tickets">
        <div>
          <h2>Tickets Content</h2>
        </div>
      </TabsContent>
    </Tabs>
  );

  return (
    <PageLayout title="Dashboard" icon={<Home className="h-6 w-6" />}>
      {isLoading ? loadingContent : renderDashboardContent()}
    </PageLayout>
  );
};

export default Dashboard;
