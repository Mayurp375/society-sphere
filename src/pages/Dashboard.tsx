import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Users, Home, FileText, Bell, AlertTriangle } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import { Society, SocietyMember, Event, Ticket } from '@/lib/database.types';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchDashboardData = async () => {
      setIsLoading(true);
      try {
        let societiesQuery = supabase.from('societies').select('*');
        
        // Apply branch and role-based filtering
        if (user) {
          // For managers, only show societies assigned to them
          if (user.role === UserRole.MANAGER && user.societyId) {
            societiesQuery = societiesQuery.eq('id', user.societyId);
          } 
          // For admins or super admins with branch filter
          else if ((user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN) && user.branchId) {
            societiesQuery = societiesQuery.eq('branch_id', user.branchId);
          }
          
          // Only show active societies
          societiesQuery = societiesQuery.eq('status', 'active');
        }
        
        const { data: societiesData, error: societiesError } = await societiesQuery;
        
        if (societiesError) throw societiesError;
        setSocieties(societiesData || []);
        
        // Get society IDs for additional queries
        const societyIds = societiesData?.map(society => society.id) || [];
        
        // Fetch members with filtering
        if (user && societyIds.length > 0 && 
            (user.role === UserRole.MANAGER || user.role === UserRole.ADMIN || 
             user.role === UserRole.SUPER_ADMIN)) {
          let membersQuery = supabase.from('society_members').select('*').eq('status', 'active');
          
          // Filter by societies
          if (societyIds.length > 0) {
            membersQuery = membersQuery.in('society_id', societyIds);
          }
          
          const { data: membersData, error: membersError } = await membersQuery.limit(10);
          
          if (membersError) throw membersError;
          setMembers(membersData || []);
        }
        
        // Fetch upcoming events with filtering
        let eventsQuery = supabase.from('events')
          .select('*')
          .gte('start_date', new Date().toISOString())
          .order('start_date', { ascending: true });
        
        // Filter events by society if applicable
        if (societyIds.length > 0) {
          eventsQuery = eventsQuery.in('society_id', societyIds);
        }
        
        const { data: eventsData, error: eventsError } = await eventsQuery.limit(5);
        
        if (eventsError) throw eventsError;
        setEvents(eventsData || []);
        
        // Fetch open tickets with filtering
        let ticketsQuery = supabase.from('tickets')
          .select('*')
          .in('status', ['open', 'in_progress'])
          .order('created_at', { ascending: false });
        
        // Filter tickets by society if applicable
        if (societyIds.length > 0) {
          ticketsQuery = ticketsQuery.in('society_id', societyIds);
        }
        
        const { data: ticketsData, error: ticketsError } = await ticketsQuery.limit(5);
        
        if (ticketsError) throw ticketsError;
        setTickets(ticketsData || []);
        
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

  return (
    <PageLayout title="Dashboard" icon={<Home className="h-6 w-6" />}>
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
                  {user?.role === UserRole.MANAGER 
                    ? 'Societies assigned to you' 
                    : user?.branchId 
                      ? `Societies in branch ${user.branchId}` 
                      : 'Active societies in the system'}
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
                  {user?.role === UserRole.MANAGER 
                    ? 'Members in your societies' 
                    : user?.branchId 
                      ? `Members in branch ${user.branchId} societies` 
                      : 'Active society members'}
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Upcoming Events
                </CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{events.length}</div>
                <p className="text-xs text-muted-foreground">
                  {user?.role === UserRole.MANAGER 
                    ? 'Events in your societies' 
                    : user?.branchId 
                      ? `Events in branch ${user.branchId} societies` 
                      : 'Events scheduled in the future'}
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
                  {user?.role === UserRole.MANAGER 
                    ? 'Tickets in your societies' 
                    : user?.branchId 
                      ? `Tickets in branch ${user.branchId} societies` 
                      : 'Tickets requiring attention'}
                </p>
              </CardContent>
            </Card>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="col-span-1">
              <CardHeader>
                <CardTitle>Recent Events</CardTitle>
                <CardDescription>
                  Upcoming events in your societies
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                  </div>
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
                            {formatDate(event.start_date)}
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
                  <div className="py-8 text-center text-muted-foreground">
                    No upcoming events
                  </div>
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
                  <div className="flex justify-center py-8">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                  </div>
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
                  <div className="py-8 text-center text-muted-foreground">
                    No open tickets
                  </div>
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
                List of all societies in the system
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                </div>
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
                    View All Societies
                  </Button>
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  No societies found
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="events" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Events</CardTitle>
              <CardDescription>
                Events scheduled in the near future
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                </div>
              ) : events.length > 0 ? (
                <div className="space-y-4">
                  {events.map((event) => (
                    <div key={event.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="mr-4 rounded-full bg-primary/10 p-2">
                          <Calendar className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{event.title}</p>
                          <div className="flex items-center text-xs text-muted-foreground">
                            <Clock className="mr-1 h-3 w-3" />
                            {formatDate(event.start_date)}
                          </div>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => navigate(`/events/${event.id}`)}
                      >
                        View
                      </Button>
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
                <div className="py-8 text-center text-muted-foreground">
                  No upcoming events
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="tickets" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Open Tickets</CardTitle>
              <CardDescription>
                Support tickets requiring attention
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                </div>
              ) : tickets.length > 0 ? (
                <div className="space-y-4">
                  {tickets.map((ticket) => (
                    <div key={ticket.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="mr-4 rounded-full bg-primary/10 p-2">
                          <Bell className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{ticket.title}</p>
                          <div className="flex items-center text-xs">
                            <span className={getPriorityColor(ticket.priority)}>
                              {ticket.priority.toUpperCase()}
                            </span>
                            {' · '}
                            <span className="text-muted-foreground">
                              {ticket.created_at ? getTimeAgo(ticket.created_at) : 'Recently'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => navigate(`/tickets/${ticket.id}`)}
                      >
                        View
                      </Button>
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
                <div className="py-8 text-center text-muted-foreground">
                  No open tickets
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
};

export default Dashboard;
