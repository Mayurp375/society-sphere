import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Users, TicketCheck, Calendar, Clock, CheckCircle2, Database } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';

interface DashboardStats {
  totalBranches: number;
  activeClients: number;
  totalUsers: number;
  totalRevenue: number;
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

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalBranches: 0,
    activeClients: 0,
    totalUsers: 0,
    totalRevenue: 0
  });
  const [recentBranches, setRecentBranches] = useState<Branch[]>([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        
        if (user.role === UserRole.SUPER_ADMIN) {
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
            totalBranches: branchCount || 0,
            activeClients: activeClientsCount || 0,
            totalUsers: userCount || 0,
            totalRevenue: totalRevenue
          });
          
          const { data: branches } = await supabase
            .from('branches')
            .select('*')
            .order('id', { ascending: false })
            .limit(3);
          
          setRecentBranches(branches || []);
          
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
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [user]);
  
  if (!user) return null;
  
  const getStatsCards = () => {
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
    }
    
    return [
      { title: 'Upcoming Events', value: '3', icon: Calendar, color: 'text-amber-500', link: '/events' },
      { title: 'Your Tickets', value: '2', icon: TicketCheck, color: 'text-red-500', link: '/tickets' },
      { title: 'Maintenance Due', value: '₹1,200', icon: Building2, color: 'text-blue-500', link: '/maintenance' },
    ];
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
                {[
                  { title: 'New complaint raised', description: 'Water leakage in Block A, Flat 203', time: '15 minutes ago' },
                  { title: 'Maintenance payment received', description: 'From Flat 105, Block C', time: '1 hour ago' },
                  { title: 'Event announced', description: 'Society Annual Meeting on 15th Aug', time: '3 hours ago' },
                  { title: 'Ticket resolved', description: 'Electricity issue in Block B', time: '5 hours ago' },
                ].map((activity, i) => (
                  <div key={i} className="flex items-start space-x-4">
                    <div className="mt-1 rounded-full bg-primary/10 p-1">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{activity.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {activity.description}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {activity.time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
        
        {user.role === UserRole.SUPER_ADMIN ? (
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
        ) : (
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Upcoming Events</CardTitle>
              <CardDescription>
                Events scheduled in your society
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start space-x-4">
                  <div className="mt-1 rounded-full bg-amber-100 p-1">
                    <Calendar className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Annual General Meeting</p>
                    <p className="text-sm text-muted-foreground">
                      Discussion on budget and maintenance plans
                    </p>
                    <p className="text-xs text-muted-foreground">
                      August 15, 2023 - 10:00 AM
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-4">
                  <div className="mt-1 rounded-full bg-green-100 p-1">
                    <Calendar className="h-4 w-4 text-green-500" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Society Cultural Fest</p>
                    <p className="text-sm text-muted-foreground">
                      Cultural performances and food stalls
                    </p>
                    <p className="text-xs text-muted-foreground">
                      August 20, 2023 - 5:00 PM
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-4">
                  <div className="mt-1 rounded-full bg-blue-100 p-1">
                    <Calendar className="h-4 w-4 text-blue-500" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Quarterly Maintenance Meeting</p>
                    <p className="text-sm text-muted-foreground">
                      Review of society maintenance
                    </p>
                    <p className="text-xs text-muted-foreground">
                      September 5, 2023 - 7:00 PM
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
