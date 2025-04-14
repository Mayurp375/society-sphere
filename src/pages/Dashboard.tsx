
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Home, User, Clock, Bell, CheckCircle, HelpCircle, AlertTriangle, CheckSquare } from 'lucide-react';
import ExpiringAMCWidget from '@/components/dashboard/ExpiringAMCWidget';
import PageLayout from '@/components/layout/PageLayout';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { getTicketsByStatus, getTicketVolumeByDate, getTopTicketSolvers, getQAScores } from '@/lib/database-operations';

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
  const [isLoading, setIsLoading] = useState(true);
  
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
            // Get tickets by status
            const { data: statusData } = await supabase
              .from('tickets')
              .select('status');
            
            // Count tickets by status manually
            const statusCounts = {
              open: 0,
              pending: 0,
              resolved: 0,
              closed: 0
            };
            
            if (statusData) {
              statusData.forEach(ticket => {
                const status = ticket.status.toLowerCase();
                if (statusCounts.hasOwnProperty(status)) {
                  statusCounts[status]++;
                }
              });
              
              const updatedTicketsByStatus = [
                { status: 'Open', count: statusCounts.open, color: '#F97316' },
                { status: 'Pending', count: statusCounts.pending, color: '#EAB308' },
                { status: 'Resolved', count: statusCounts.resolved, color: '#22C55E' },
                { status: 'Closed', count: statusCounts.closed, color: '#3B82F6' },
              ];
              
              setTicketsByStatus(updatedTicketsByStatus);
            }

            // Get ticket volume data
            const today = new Date();
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(today.getDate() - 7);
            
            const { data: volumeData } = await supabase
              .from('tickets')
              .select('created_at, id')
              .gte('created_at', sevenDaysAgo.toISOString())
              .lte('created_at', today.toISOString());

            if (volumeData) {
              const volumeByDay = {};
              for (let i = 0; i < 7; i++) {
                const date = new Date();
                date.setDate(today.getDate() - i);
                const dateStr = date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
                volumeByDay[dateStr] = 0;
              }

              volumeData.forEach(ticket => {
                const ticketDate = new Date(ticket.created_at);
                const dateStr = ticketDate.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
                if (volumeByDay[dateStr] !== undefined) {
                  volumeByDay[dateStr]++;
                }
              });

              const formattedVolumeData = Object.entries(volumeByDay).map(([date, tickets]) => ({
                date,
                tickets
              })).reverse();

              setTicketVolume(formattedVolumeData);
            }

            // Get top solvers data
            const { data: allTickets } = await supabase
              .from('tickets')
              .select('assigned_to, status');
            
            // Count tickets per solver
            const solverCounts = {};
            if (allTickets) {
              allTickets.forEach(ticket => {
                if (ticket.assigned_to && ticket.status === 'resolved') {
                  solverCounts[ticket.assigned_to] = (solverCounts[ticket.assigned_to] || 0) + 1;
                }
              });
            }
            
            // Get solver names from auth_users table
            const solverIds = Object.keys(solverCounts);
            
            if (solverIds.length === 0) {
              setTopTicketSolvers([
                { name: 'Ava Gilbert', count: 222 },
                { name: 'Tobias Merritt', count: 201 },
                { name: 'Elena Rodriguez', count: 187 },
                { name: 'Marcus Chen', count: 175 },
                { name: 'Sophia Williams', count: 163 },
              ]);
            } else {
              const { data: users } = await supabase
                .from('auth_users')
                .select('id, name')
                .in('id', solverIds);
              
              // Create result array with names and counts
              const result = solverIds.map(id => {
                const user = users?.find(u => u.id === id);
                return {
                  name: user?.name || 'Unknown',
                  count: solverCounts[id]
                };
              });
              
              // Sort by count descending and limit
              result.sort((a, b) => b.count - a.count);
              setTopTicketSolvers(result.slice(0, 5));
            }

            // Set QA scores (sample data for now)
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
        
        {isAdminOrManager ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card className="col-span-1 bg-card/90 border-[#9b87f5]/20 shadow-lg">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-[#9b87f5]">CSAT This Month</CardTitle>
                  <CardDescription>Customer Satisfaction Score</CardDescription>
                </CardHeader>
                <CardContent className="pb-2">
                  <div className="relative h-44 flex items-center justify-center">
                    <div className="absolute text-4xl font-bold text-[#22C55E]">{csatScore}%</div>
                    <svg className="w-full h-full" viewBox="0 0 100 50">
                      <path
                        d="M 10 40 A 40 40 0 1 1 90 40"
                        fill="none"
                        stroke="#333"
                        strokeWidth="5"
                      />
                      <path
                        d="M 10 40 A 40 40 0 1 1 90 40"
                        fill="none"
                        stroke="#22C55E"
                        strokeWidth="5"
                        strokeDasharray="188.5"
                        strokeDashoffset="9.4"
                      />
                      <line
                        x1="50"
                        y1="40"
                        x2="85"
                        y2="25"
                        stroke="#ffffff"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <circle cx="50" cy="40" r="3" fill="#ffffff" />
                    </svg>
                    <div className="absolute bottom-0 w-full flex justify-between px-4 text-xs text-muted-foreground">
                      <span>80%</span>
                      <span>90%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="col-span-1 bg-card/90 border-[#9b87f5]/20 shadow-lg">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-[#9b87f5]">Today's Summary</CardTitle>
                  <CardDescription>Key performance metrics</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#1EAEDB]" />
                      <span className="text-sm">First Response Time</span>
                    </div>
                    <span className="font-medium">18 minutes</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-[#22C55E]" />
                      <span className="text-sm">Full Resolution Time</span>
                    </div>
                    <span className="font-medium">1 hour</span>
                  </div>
                  <Alert className="bg-red-500/10 border-red-500/30 text-white">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    <AlertTitle className="text-red-500">Attention Needed</AlertTitle>
                    <AlertDescription className="text-sm">
                      {ticketsByStatus.find(t => t.status === 'Open')?.count || 45} unassigned tickets pending
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>

              <Card className="col-span-1 bg-card/90 border-[#9b87f5]/20 shadow-lg">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-[#9b87f5]">Top Ticket Solvers</CardTitle>
                  <CardDescription>This week's performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {topTicketSolvers.map((solver, index) => (
                      <li key={index} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1EAEDB]/20 text-xs font-medium text-[#1EAEDB]">
                            {index + 1}
                          </div>
                          <span>{solver.name}</span>
                        </div>
                        <span className="font-medium">{solver.count}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card className="col-span-1 md:col-span-2 bg-card/90 border-[#9b87f5]/20 shadow-lg">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-[#9b87f5]">Tickets by Status</CardTitle>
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

              <Card className="col-span-1 bg-card/90 border-[#9b87f5]/20 shadow-lg">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-[#9b87f5]">QA This Week</CardTitle>
                  <CardDescription>Quality assurance scores</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {qaScores.map((qa, index) => (
                      <div key={index} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>{qa.name}</span>
                          <span className="font-medium">{qa.score}%</span>
                        </div>
                        <Progress 
                          value={qa.score} 
                          className="h-2"
                          indicatorColor={
                            qa.score >= 90 ? '#22C55E' : 
                            qa.score >= 80 ? '#EAB308' : '#F43F5E'
                          }
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="col-span-1 md:col-span-2 bg-card/90 border-[#9b87f5]/20 shadow-lg">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-[#9b87f5]">Ticket Volume</CardTitle>
                  <CardDescription>This week's activity</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ChartContainer
                      config={{
                        line: { color: "#9b87f5" },
                        grid: { color: "#333" },
                        tooltip: { color: "#222" },
                      }}
                    >
                      <LineChart data={ticketVolume} margin={{ top: 5, right: 20, bottom: 20, left: 20 }}>
                        <CartesianGrid stroke="#333" strokeDasharray="3 3" />
                        <XAxis dataKey="date" stroke="#9F9EA1" fontSize={12} />
                        <YAxis stroke="#9F9EA1" fontSize={12} domain={[0, 600]} />
                        <Tooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              return (
                                <div className="rounded-lg border bg-card p-2 shadow-sm">
                                  <div className="text-sm font-medium">{payload[0].payload.date}</div>
                                  <div className="text-sm text-muted-foreground">
                                    Tickets: <span className="font-medium">{payload[0].value}</span>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }} 
                        />
                        <Line 
                          type="monotone" 
                          dataKey="tickets" 
                          stroke="#9b87f5" 
                          strokeWidth={2} 
                          dot={{ r: 4, fill: "#9b87f5" }} 
                          activeDot={{ r: 6, fill: "#D946EF" }} 
                        />
                      </LineChart>
                    </ChartContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="mt-8 px-4 py-3 bg-[#222222] rounded-lg border border-[#333] shadow flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[#9b87f5]" />
                <span className="text-sm text-muted-foreground">Helpdesk dashboard</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#9b87f5]" />
                <span className="text-sm">{currentTime}</span>
              </div>
            </div>
          </>
        ) : (
          <>
            {canSeeAMCWidget && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1">
                  <ExpiringAMCWidget />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </PageLayout>
  );
};

export default Dashboard;
