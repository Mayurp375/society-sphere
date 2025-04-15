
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
            // Get tickets by status using the function from database-operations
            const statusData = await getTicketsByStatus();
            if (statusData) {
              setTicketsByStatus(statusData);
            }

            // Get ticket volume data using the function from database-operations
            const volumeData = await getTicketVolumeByDate(7);
            if (volumeData) {
              setTicketVolume(volumeData);
            }

            // Get top solvers data using the function from database-operations
            const solversData = await getTopTicketSolvers();
            if (solversData) {
              setTopTicketSolvers(solversData);
            } else {
              // Fallback data if API call fails
              setTopTicketSolvers([
                { name: 'Ava Gilbert', count: 222 },
                { name: 'Tobias Merritt', count: 201 },
                { name: 'Elena Rodriguez', count: 187 },
                { name: 'Marcus Chen', count: 175 },
                { name: 'Sophia Williams', count: 163 },
              ]);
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
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {canSeeAMCWidget && (
            <div className="md:col-span-1">
              <ExpiringAMCWidget />
            </div>
          )}
          
          {isAdminOrManager && (
            <>
              <Card className="col-span-1 md:col-span-1 bg-card/90 border-[#9b87f5]/20 shadow-lg">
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

              <Card className="col-span-1 md:col-span-1 bg-card/90 border-[#9b87f5]/20 shadow-lg">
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
            </>
          )}
        </div>
        
        {isAdminOrManager && (
          <Card className="col-span-1 md:col-span-2 bg-card/90 border-[#9b87f5]/20 shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg text-[#9b87f5]">TimeSheet</CardTitle>
              <CardDescription>Approval and Review</CardDescription>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm text-left border-collapse border border-gray-700">
                <thead className="bg-gray-800 text-gray-300">
                  <tr>
                    <th className="border border-gray-700 px-4 py-2">Manager</th>
                    <th className="border border-gray-700 px-4 py-2">Pending</th>
                    <th className="border border-gray-700 px-4 py-2">Review</th>
                    <th className="border border-gray-700 px-4 py-2">Reject</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-gray-900 text-gray-100">
                    <td className="border border-gray-700 px-4 py-2">John Doe</td>
                    <td className="border border-gray-700 px-4 py-2">5</td>
                    <td className="border border-gray-700 px-4 py-2">10</td>
                    <td className="border border-gray-700 px-4 py-2">2</td>
                  </tr>
                  <tr className="bg-gray-800 text-gray-100">
                    <td className="border border-gray-700 px-4 py-2">Jane Smith</td>
                    <td className="border border-gray-700 px-4 py-2">3</td>
                    <td className="border border-gray-700 px-4 py-2">8</td>
                    <td className="border border-gray-700 px-4 py-2">1</td>
                  </tr>
                  <tr className="bg-gray-900 text-gray-100">
                    <td className="border border-gray-700 px-4 py-2">Alice Johnson</td>
                    <td className="border border-gray-700 px-4 py-2">7</td>
                    <td className="border border-gray-700 px-4 py-2">12</td>
                    <td className="border border-gray-700 px-4 py-2">0</td>
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </div>
    </PageLayout>
  );
};

export default Dashboard;
