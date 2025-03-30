
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Users, TicketCheck, Calendar, Clock, CheckCircle2 } from 'lucide-react';

// Dashboard stats for different user roles
const dashboardStats = {
  [UserRole.SUPER_ADMIN]: [
    { title: 'Total Branches', value: '8', icon: Building2, color: 'text-blue-500' },
    { title: 'Active Clients', value: '24', icon: Users, color: 'text-green-500' },
    { title: 'Total Users', value: '1,248', icon: Users, color: 'text-purple-500' },
    { title: 'Revenue', value: '₹142,384', icon: Building2, color: 'text-amber-500' },
  ],
  [UserRole.ADMIN]: [
    { title: 'Total Societies', value: '12', icon: Building2, color: 'text-blue-500' },
    { title: 'Total Managers', value: '5', icon: Users, color: 'text-green-500' },
    { title: 'Total Complaints', value: '38', icon: TicketCheck, color: 'text-red-500' },
    { title: 'Upcoming Events', value: '7', icon: Calendar, color: 'text-amber-500' },
  ],
  [UserRole.MANAGER]: [
    { title: 'Assigned Societies', value: '4', icon: Building2, color: 'text-blue-500' },
    { title: 'Total Complaints', value: '23', icon: TicketCheck, color: 'text-red-500' },
    { title: 'Upcoming Events', value: '5', icon: Calendar, color: 'text-amber-500' },
    { title: 'Open Tickets', value: '12', icon: TicketCheck, color: 'text-orange-500' },
  ],
  [UserRole.SCT]: [
    { title: 'Upcoming Events', value: '3', icon: Calendar, color: 'text-amber-500' },
    { title: 'Latest Tickets', value: '7', icon: TicketCheck, color: 'text-red-500' },
    { title: 'Pending Maintenance', value: '5', icon: Building2, color: 'text-blue-500' },
    { title: 'Timesheet Reviews', value: '2', icon: Clock, color: 'text-green-500' },
  ],
  [UserRole.COMMITTEE]: [
    { title: 'Upcoming Events', value: '3', icon: Calendar, color: 'text-amber-500' },
    { title: 'Latest Tickets', value: '5', icon: TicketCheck, color: 'text-red-500' },
    { title: 'Pending Maintenance', value: '8', icon: Building2, color: 'text-blue-500' },
  ],
  [UserRole.MEMBER]: [
    { title: 'Upcoming Events', value: '3', icon: Calendar, color: 'text-amber-500' },
    { title: 'Your Tickets', value: '2', icon: TicketCheck, color: 'text-red-500' },
    { title: 'Maintenance Due', value: '₹1,200', icon: Building2, color: 'text-blue-500' },
  ],
};

// Recent activity items
const recentActivity = [
  { title: 'New complaint raised', description: 'Water leakage in Block A, Flat 203', time: '15 minutes ago' },
  { title: 'Maintenance payment received', description: 'From Flat 105, Block C', time: '1 hour ago' },
  { title: 'Event announced', description: 'Society Annual Meeting on 15th Aug', time: '3 hours ago' },
  { title: 'Ticket resolved', description: 'Electricity issue in Block B', time: '5 hours ago' },
];

const Dashboard = () => {
  const { user } = useAuth();
  
  if (!user) return null;
  
  // Get stats based on user role
  const stats = dashboardStats[user.role] || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Welcome back, {user.name}!</h2>
        <p className="text-muted-foreground">
          Here's an overview of your {user.role.replace('_', ' ')} dashboard
        </p>
      </div>
      
      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <Card key={i}>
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
        ))}
      </div>
      
      {/* Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Latest updates in your society
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity, i) => (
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
        
        {/* Upcoming Events */}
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
      </div>
    </div>
  );
};

export default Dashboard;
