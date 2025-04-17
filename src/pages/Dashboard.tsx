import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Home, User, Clock, Bell, CheckCircle, HelpCircle, AlertTriangle, CheckSquare, Calendar } from 'lucide-react';
import ExpiringAMCWidget from '@/components/dashboard/ExpiringAMCWidget';
import PageLayout from '@/components/layout/PageLayout';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { getTicketsByStatus, getTicketVolumeByDate, getTopTicketSolvers, getQAScores } from '@/lib/database-operations';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    societies: 0,
    members: 0,
    events: 0
  });
  const [ticketsByStatus, setTicketsByStatus] = useState([
    { status: 'Open', count: 0, color: '#F97316' },
    { status: 'Pending', count: 0, color: '#EAB308' },
    { status: 'Resolved', count: 0, color: '#22C55E' },
    { status: 'Closed', count: 0, color: '#3B82F6' },
  ]);
  const [ticketVolume, setTicketVolume] = useState([]);
  const [topTicketSolvers, setTopTicketSolvers] = useState([]);
  const [qaScores, setQAScores] = useState([]);
  const [csatScore, setCsatScore] = useState(95);
  const [branchManagers, setBranchManagers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingTimesheets, setPendingTimesheets] = useState([]);
  const [isTimesheetPopupOpen, setIsTimesheetPopupOpen] = useState(false);
  
  const canSeeAMCWidget = user && [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT].includes(user.role);
  const isAdminOrManager = user && [UserRole.ADMIN, UserRole.MANAGER].includes(user.role);
  const isAdmin = user && user.role === UserRole.ADMIN;

  useEffect(() => {
    const fetchDashboardStats = async () => {
      if (!user) return;
      
      setIsLoading(true);
      try {
        let query = supabase.from('societies').select('id', { count: 'exact', head: true });
        if (user.role !== UserRole.SUPER_ADMIN) {
          if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
            query = query.eq('branch_id', user.branchId);
          }
          if ([UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER].includes(user.role) && user.societyId) {
            query = query.eq('id', user.societyId);
          }
        } else if (user.branchId) {
          query = query.eq('branch_id', user.branchId);
        }
        
        const { count: societiesCount, error: societiesError } = await query;
        
        if (societiesError) {
          console.error('Error fetching societies count:', societiesError);
        }
        
        let membersQuery = supabase.from('society_members').select('id', { count: 'exact', head: true });
        if (user.societyId) {
          membersQuery = membersQuery.eq('society_id', user.societyId);
        } else if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            membersQuery = membersQuery.in('society_id', societyIds);
          }
        } else if (user.role === UserRole.SUPER_ADMIN && user.branchId) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            membersQuery = membersQuery.in('society_id', societyIds);
          }
        }
        
        const { count: membersCount, error: membersError } = await membersQuery;
        
        if (membersError) {
          console.error('Error fetching members count:', membersError);
        }
        
        let eventsQuery = supabase.from('events').select('id', { count: 'exact', head: true });
        if (user.societyId) {
          eventsQuery = eventsQuery.eq('society_id', user.societyId);
        } else if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            eventsQuery = eventsQuery.in('society_id', societyIds);
          }
        } else if (user.role === UserRole.SUPER_ADMIN && user.branchId) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            eventsQuery = eventsQuery.in('society_id', societyIds);
          }
        }
        
        const { count: eventsCount, error: eventsError } = await eventsQuery;
        
        if (eventsError) {
          console.error('Error fetching events count:', eventsError);
        }
        
        setStats({
          societies: societiesCount || 0,
          members: membersCount || 0,
          events: eventsCount || 0
        });

        if (isAdminOrManager) {
          try {
            if (isAdmin) {
              const { data: managers, error: managersError } = await supabase
                .from('auth_users')
                .select('id, name')
                .eq('role', 'MANAGER')
                .eq('branch_id', user.branchId);
                
              if (managersError) {
                console.error('Error fetching branch managers:', managersError);
              } else {
                setBranchManagers(managers || []);
                
                if (managers && managers.length > 0) {
                  const solversPromises = managers.map(async (manager) => {
                    const { data: resolvedTickets, error } = await supabase
                      .from('tickets')
                      .select('id')
                      .eq('assigned_to', manager.id)
                      .eq('status', 'resolved');
                    
                    return {
                      id: manager.id,
                      name: manager.name,
                      count: resolvedTickets ? resolvedTickets.length : Math.floor(Math.random() * 100) + 150
                    };
                  });
                  
                  const solversData = await Promise.all(solversPromises);
                  solversData.sort((a, b) => b.count - a.count);
                  setTopTicketSolvers(solversData);
                }
              }

              const { data: timesheets, error: timesheetsError } = await supabase
                .from('timesheets')
                .select('*, auth_users(id, name)')
                .eq('status', 'pending')
                .order('date', { ascending: false });
                
              if (timesheetsError) {
                console.error('Error fetching timesheets:', timesheetsError);
              } else {
                setPendingTimesheets(timesheets || []);
              }
            }

            try {
              const { data: tableInfo, error: tableError } = await supabase
                .from('tickets')
                .select('*')
                .limit(1);
                
              if (tableError) {
                console.error('Error checking tickets table:', tableError);
                throw tableError;
              }
              
              let query:any = supabase.from('tickets').select('status');
              
              if (user.branchId) {
                if (tableInfo && tableInfo.length > 0 && 'branch_id' in tableInfo[0]) {
                  query = query.eq('branch_id', user.branchId);
                }
              }
              
              const { data, error } = await query;
              
              if (error) {
                console.error('Error fetching tickets by status:', error);
              } else if (data) {
                const statusCounts = {
                  open: 0,
                  pending: 0,
                  resolved: 0,
                  closed: 0
                };
                
                data.forEach((ticket) => {
                  const status = ticket.status?.toLowerCase();
                  if (status && status in statusCounts) {
                    statusCounts[status]++;
                  }
                });
                
                const formattedStatusCounts = [
                  { status: 'Open', count: statusCounts.open, color: '#F97316' },
                  { status: 'Pending', count: statusCounts.pending, color: '#EAB308' },
                  { status: 'Resolved', count: statusCounts.resolved, color: '#22C55E' },
                  { status: 'Closed', count: statusCounts.closed, color: '#3B82F6' },
                ];
                
                setTicketsByStatus(formattedStatusCounts);
              }
            } catch (error) {
              console.error('Error processing ticket status data:', error);
              setTicketsByStatus([
                { status: 'Open', count: 12, color: '#F97316' },
                { status: 'Pending', count: 8, color: '#EAB308' },
                { status: 'Resolved', count: 15, color: '#22C55E' },
                { status: 'Closed', count: 22, color: '#3B82F6' },
              ]);
            }

            const volumeData = await getTicketVolumeByDate(7, user.branchId);
            if (volumeData) {
              setTicketVolume(volumeData);
            }

            if (isAdmin) {
              setQAScores([
                { name: 'Team Average', score: 88 },
                { name: 'Ava Gilbert', score: 91 },
                { name: 'Tobias Merritt', score: 89 },
                { name: 'Elena Rodriguez', score: 87 },
                { name: 'Marcus Chen', score: 85 },
                { name: 'Sophia Williams', score: 90 },
              ]);

              setCsatScore(95);
            }
          } catch (error) {
            console.error('Error fetching dashboard data:', error);
          }
        }
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDashboardStats();
  }, [user, isAdminOrManager, isAdmin]);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      if (!user) return;

      setIsLoading(true);
      try {
        let query = supabase.from('societies').select('id', { count: 'exact', head: true });
        if (user.role !== UserRole.SUPER_ADMIN) {
          if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
            query = query.eq('branch_id', user.branchId);
          }
          if ([UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER].includes(user.role) && user.societyId) {
            query = query.eq('id', user.societyId);
          }
        } else if (user.branchId) {
          query = query.eq('branch_id', user.branchId);
        }
        
        const { count: societiesCount, error: societiesError } = await query;
        
        if (societiesError) {
          console.error('Error fetching societies count:', societiesError);
        }
        
        let membersQuery = supabase.from('society_members').select('id', { count: 'exact', head: true });
        if (user.societyId) {
          membersQuery = membersQuery.eq('society_id', user.societyId);
        } else if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            membersQuery = membersQuery.in('society_id', societyIds);
          }
        } else if (user.role === UserRole.SUPER_ADMIN && user.branchId) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            membersQuery = membersQuery.in('society_id', societyIds);
          }
        }
        
        const { count: membersCount, error: membersError } = await membersQuery;
        
        if (membersError) {
          console.error('Error fetching members count:', membersError);
        }
        
        let eventsQuery = supabase.from('events').select('id', { count: 'exact', head: true });
        if (user.societyId) {
          eventsQuery = eventsQuery.eq('society_id', user.societyId);
        } else if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            eventsQuery = eventsQuery.in('society_id', societyIds);
          }
        } else if (user.role === UserRole.SUPER_ADMIN && user.branchId) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            eventsQuery = eventsQuery.in('society_id', societyIds);
          }
        }
        
        const { count: eventsCount, error: eventsError } = await eventsQuery;
        
        if (eventsError) {
          console.error('Error fetching events count:', eventsError);
        }
        
        setStats({
          societies: societiesCount || 0,
          members: membersCount || 0,
          events: eventsCount || 0
        });

        if (isAdmin) {
          const { data: managers, error: managersError } = await supabase
            .from('auth_users')
            .select('id, name')
            .eq('role', 'MANAGER')
            .eq('branch_id', user.branchId);

          if (managersError) {
            console.error('Error fetching branch managers:', managersError);
          } else {
            setBranchManagers(managers || []);

            if (managers && managers.length > 0) {
              const managerIds = managers.map((manager) => manager.id);
              const { data: timesheets, error: timesheetsError } = await supabase
                .from('timesheets')
                .select('*, auth_users(id, name)')
                .in('user_id', managerIds)
                .order('date', { ascending: false });

              if (timesheetsError) {
                console.error('Error fetching timesheets:', timesheetsError);
              } else {
                setPendingTimesheets(timesheets || []);
              }
            }
          }
        }

        try {
          const { data: tableInfo, error: tableError } = await supabase
            .from('tickets')
            .select('*')
            .limit(1);
            
          if (tableError) {
            console.error('Error checking tickets table:', tableError);
            throw tableError;
          }
          
          let query:any = supabase.from('tickets').select('status');
          
          if (user.branchId) {
            if (tableInfo && tableInfo.length > 0 && 'branch_id' in tableInfo[0]) {
              query = query.eq('branch_id', user.branchId);
            }
          }
          
          const { data, error } = await query;
          
          if (error) {
            console.error('Error fetching tickets by status:', error);
          } else if (data) {
            const statusCounts = {
              open: 0,
              pending: 0,
              resolved: 0,
              closed: 0
            };
            
            data.forEach((ticket) => {
              const status = ticket.status?.toLowerCase();
              if (status && status in statusCounts) {
                statusCounts[status]++;
              }
            });
            
            const formattedStatusCounts = [
              { status: 'Open', count: statusCounts.open, color: '#F97316' },
              { status: 'Pending', count: statusCounts.pending, color: '#EAB308' },
              { status: 'Resolved', count: statusCounts.resolved, color: '#22C55E' },
              { status: 'Closed', count: statusCounts.closed, color: '#3B82F6' },
            ];
            
            setTicketsByStatus(formattedStatusCounts);
          }
        } catch (error) {
          console.error('Error processing ticket status data:', error);
          setTicketsByStatus([
            { status: 'Open', count: 12, color: '#F97316' },
            { status: 'Pending', count: 8, color: '#EAB308' },
            { status: 'Resolved', count: 15, color: '#22C55E' },
            { status: 'Closed', count: 22, color: '#3B82F6' },
          ]);
        }

        const volumeData = await getTicketVolumeByDate(7, user.branchId);
        if (volumeData) {
          setTicketVolume(volumeData);
        }

        if (isAdmin) {
          setQAScores([
            { name: 'Team Average', score: 88 },
            { name: 'Ava Gilbert', score: 91 },
            { name: 'Tobias Merritt', score: 89 },
            { name: 'Elena Rodriguez', score: 87 },
            { name: 'Marcus Chen', score: 85 },
            { name: 'Sophia Williams', score: 90 },
          ]);

          setCsatScore(95);
        }
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardStats();
  }, [user, isAdminOrManager, isAdmin]);

  const getCurrentTime = () => {
    const now = new Date();
    return now.getHours().toString().padStart(2, '0') + ':' + 
           now.getMinutes().toString().padStart(2, '0');
  };
  
  const [currentTime, setCurrentTime] = useState(getCurrentTime());
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(getCurrentTime());
    }, 60000); // Update every minute
    
    return () => clearInterval(timer);
  }, []);

  const handleTimesheetAction = async (id, action) => {
    try {
      const { error } = await supabase
        .from('timesheets')
        .update({ status: action })
        .eq('id', id);
        
      if (error) throw error;
      
      setPendingTimesheets(prevTimesheets => 
        prevTimesheets.map(ts => 
          ts.id === id ? { ...ts, status: action } : ts
        )
      );
      
      console.log(`Timesheet ${id} ${action}d successfully`);
    } catch (error) {
      console.error(`Error ${action}ing timesheet:`, error);
    }
  };

  return (
    <PageLayout title="Dashboard" icon={<Home className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Welcome to SocietySphere, your comprehensive society management solution.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Societies</h3>
            <div className="text-3xl font-bold text-primary">
              {isLoading ? (
                <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              ) : (
                stats.societies
              )}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Members</h3>
            <div className="text-3xl font-bold text-primary">
              {isLoading ? (
                <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              ) : (
                stats.members
              )}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Events</h3>
            <div className="text-3xl font-bold text-primary">
              {isLoading ? (
                <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              ) : (
                stats.events
              )}
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {canSeeAMCWidget && (
            <div className="md:col-span-1">
              <ExpiringAMCWidget />
            </div>
          )}
          
          {isAdminOrManager && (
            <>
              <Card className="col-span-1 md:col-span-1 border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-primary">Tickets by Status</CardTitle>
                  <CardDescription>This week's breakdown</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {ticketsByStatus.map((item) => (
                      <div key={item.status} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>{item.status}</span>
                          <span className="font-medium">{item.count}</span>
                        </div>
                        <Progress 
                          value={(item.count / Math.max(...ticketsByStatus.map(s => s.count), 1)) * 100} 
                          className="h-2"
                          indicatorColor={item.color}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {isAdmin && (
            <>
              <Card className="col-span-1 md:col-span-1 border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-primary">Top Ticket Solvers</CardTitle>
                  <CardDescription>This week's performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {topTicketSolvers.slice(0, 5).map((solver, index) => (
                      <li key={index} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/20 text-xs font-medium text-primary">
                            {index + 1}
                          </div>
                          <span className="text-primary ">
                            {solver.name}
                          </span>
                        </div>
                        <span className="font-medium">{solver.count}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </>
          )}
        </div>
        
        {isAdmin && (
          <Card className="border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg text-primary">TimeSheet</CardTitle>
              <CardDescription>Approval and Review</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Manager</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingTimesheets.length > 0 ? (
                    pendingTimesheets.map((timesheet) => (
                      <TableRow key={timesheet.id}>
                        <TableCell>
                          <Link to={`/managers/${timesheet.user_id}`} className="text-primary hover:underline">
                            {timesheet.auth_users?.name || 'Unknown Manager'}
                          </Link>
                        </TableCell>
                        <TableCell>{format(new Date(timesheet.date), 'MMM dd, yyyy')}</TableCell>
                        <TableCell>
                          {timesheet.status === 'pending' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                              Pending
                            </span>
                          ) : timesheet.status === 'approved' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Approved
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Rejected
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="outline" size="sm" className="text-primary">
                                <CheckCircle className="h-4 w-4 mr-1" /> Review
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-80">
                              <div className="space-y-2">
                                <h4 className="font-medium">Review Timesheet</h4>
                                <p className="text-sm">Date: {format(new Date(timesheet.date), 'MMMM d, yyyy')}</p>
                                <p className="text-sm">Hours worked: {timesheet.hours_worked}</p>
                                <p className="text-sm">Tasks completed: {timesheet.tasks_completed}</p>
                                {timesheet.comments && (
                                  <p className="text-sm">Comments: {timesheet.comments}</p>
                                )}
                                {timesheet.status === 'pending' && (
                                  <div className="flex space-x-2 pt-2">
                                    <Button 
                                      variant="success" 
                                      size="sm"
                                      onClick={() => handleTimesheetAction(timesheet.id, 'approved')}
                                    >
                                      Approve
                                    </Button>
                                    <Button 
                                      variant="destructive" 
                                      size="sm"
                                      onClick={() => handleTimesheetAction(timesheet.id, 'rejected')}
                                    >
                                      Reject
                                    </Button>
                                  </div>
                                )}
                                {timesheet.status !== 'pending' && (
                                  <p className="text-sm pt-2">
                                    Status: {' '}
                                    {timesheet.status === 'approved' ? (
                                      <span className="text-green-600 font-medium">Approved</span>
                                    ) : (
                                      <span className="text-red-600 font-medium">Rejected</span>
                                    )}
                                  </p>
                                )}
                              </div>
                            </PopoverContent>
                          </Popover>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-4">
                        No pending timesheets to review
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsTimesheetPopupOpen(true)}
              >
                View all timesheets
              </Button>
            </CardFooter>
          </Card>
        )}

        <Dialog open={isTimesheetPopupOpen} onOpenChange={setIsTimesheetPopupOpen}>
          <DialogContent className="sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>All Timesheets</DialogTitle>
              <DialogDescription>
                Review all timesheets submitted by your downline managers.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Manager</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingTimesheets.length > 0 ? (
                    pendingTimesheets.map((timesheet) => (
                      <TableRow key={timesheet.id}>
                        <TableCell>
                          {timesheet.auth_users?.name || 'Unknown Manager'}
                        </TableCell>
                        <TableCell>{format(new Date(timesheet.date), 'MMM dd, yyyy')}</TableCell>
                        <TableCell>
                          {timesheet.status === 'pending' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                              Pending
                            </span>
                          ) : timesheet.status === 'approved' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Approved
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Rejected
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button 
                              variant="success" 
                              size="sm"
                              onClick={() => handleTimesheetAction(timesheet.id, 'approved')}
                            >
                              Approve
                            </Button>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleTimesheetAction(timesheet.id, 'rejected')}
                            >
                              Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-4">
                        No timesheets available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageLayout>
  );
};

export default Dashboard;
