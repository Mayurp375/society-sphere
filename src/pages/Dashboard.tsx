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
  
  const canSeeAMCWidget = user && [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT].includes(user.role);
  const isAdminOrManager = user && [UserRole.ADMIN, UserRole.MANAGER].includes(user.role);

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

            const statusData = await getTicketsByStatus(user.branchId);
            if (statusData) {
              setTicketsByStatus(statusData);
            }

            const volumeData = await getTicketVolumeByDate(7, user.branchId);
            if (volumeData) {
              setTicketVolume(volumeData);
            }

            setQAScores([
              { name: 'Team Average', score: 88 },
              { name: 'Ava Gilbert', score: 91 },
              { name: 'Tobias Merritt', score: 89 },
              { name: 'Elena Rodriguez', score: 87 },
              { name: 'Marcus Chen', score: 85 },
              { name: 'Sophia Williams', score: 90 },
            ]);

            setCsatScore(95);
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
  }, [user, isAdminOrManager]);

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
                          value={(item.count / 600) * 100} 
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

          {user.role === UserRole.ADMIN && (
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
                          <Link to={`/managers/${solver.id}`} className="text-primary hover:underline">
                            {solver.name}
                          </Link>
                        </div>
                        <span className="font-medium">{solver.count}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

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
                  <Link to="/timesheets">
                    <Button variant="outline" size="sm">
                      View all timesheets
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            </>
          )}
        </div>
        
        {isAdminOrManager && (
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
              <Link to="/timesheets">
                <Button variant="outline" size="sm">
                  View all timesheets
                </Button>
              </Link>
            </CardFooter>
          </Card>
        )}
      </div>
    </PageLayout>
  );
};

export default Dashboard;
