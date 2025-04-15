
import { useState, useEffect } from 'react';
import { Clock, Calendar, FileText, FileClock, BellRing } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PageLayout from '@/components/layout/PageLayout';
import ClockInOutButton from '@/components/timesheet/ClockInOutButton';
import TimesheetForm from '@/components/timesheet/TimesheetForm';
import TimesheetHistory from '@/components/timesheet/TimesheetHistory';
import AttendanceHistory from '@/components/timesheet/AttendanceHistory';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button'; // Updated to use correct casing
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { differenceInHours, parseISO } from 'date-fns';
import { toast } from 'sonner';

interface Notification {
  id: string;
  type: string;
  status: string;
  date: string;
  message: string;
  timestamp: string;
  read: boolean; // Adding the read property to the notification interface
}

const TimesheetPage = () => {
  const { user } = useAuth();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  
  const handleDataRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };
  
  useEffect(() => {
    const fetchTodayAttendance = async () => {
      if (!user?.id) return;
      
      try {
        const today = format(new Date(), 'yyyy-MM-dd');
        
        const { data, error } = await supabase
          .from('attendance')
          .select('*')
          .eq('user_id', user.id)
          .eq('date', today)
          .maybeSingle();
        
        if (error) throw error;
        
        setTodayAttendance(data);
      } catch (error) {
        console.error('Error fetching today\'s attendance:', error);
      }
    };
    
    fetchTodayAttendance();
    
    // Set up interval to refresh every minute
    const interval = setInterval(fetchTodayAttendance, 60000);
    
    return () => clearInterval(interval);
  }, [user?.id, refreshTrigger]);
  
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user?.id) return;
      
      try {
        // Fetch timesheet status changes
        const { data, error } = await supabase
          .from('timesheets')
          .select('*')
          .eq('user_id', user.id)
          .in('status', ['approved', 'rejected'])
          .order('updated_at', { ascending: false })
          .limit(5);
        
        if (error) throw error;
        
        if (data) {
          const formattedNotifications: Notification[] = data.map(sheet => ({
            id: sheet.id,
            type: 'timesheet',
            status: sheet.status,
            date: sheet.date,
            message: `Your timesheet for ${format(new Date(sheet.date), 'MMMM d, yyyy')} was ${sheet.status}`,
            timestamp: sheet.updated_at,
            read: false
          }));
          
          setNotifications(formattedNotifications);
          
          // Check for new notifications
          if (formattedNotifications.some(notification => !notification.read)) {
            setHasNewNotifications(true);
          }
        }
      } catch (error) {
        console.error('Error fetching notifications:', error);
      }
    };
    
    fetchNotifications();
  }, [user?.id, refreshTrigger]);
  
  const calculateWorkingHours = () => {
    if (!todayAttendance || !todayAttendance.clock_in) return 'Not checked in';
    
    if (todayAttendance.clock_out) {
      // If checked out, calculate from clock_in to clock_out
      const clockIn = parseISO(todayAttendance.clock_in);
      const clockOut = parseISO(todayAttendance.clock_out);
      const hours = differenceInHours(clockOut, clockIn, { roundingMethod: 'ceil' });
      return `${hours} hour${hours !== 1 ? 's' : ''}`;
    } else {
      // If still checked in, calculate from clock_in to now
      const clockIn = parseISO(todayAttendance.clock_in);
      const now = new Date();
      const hours = differenceInHours(now, clockIn, { roundingMethod: 'ceil' });
      return `${hours} hour${hours !== 1 ? 's' : ''} (ongoing)`;
    }
  };
  
  const handleToggleNotifications = () => {
    setShowNotifications(prev => !prev);
    if (hasNewNotifications) {
      setHasNewNotifications(false);
    }
  };
  
  const handleMarkAsRead = async (notificationId: string) => {
    // Mark notification as read in your state
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === notificationId 
          ? { ...notification, read: true } 
          : notification
      )
    );
    
    // In a real app, you'd update the database as well
    toast.success('Notification marked as read');
  };
  
  return (
    <PageLayout title="Timesheet" icon={<Clock className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            Track and manage work hours, attendance, and timesheets.
          </p>
          
          <div className="relative">
            <Button 
              onClick={handleToggleNotifications}
              variant="ghost" 
              size="icon"
              className="relative"
            >
              <BellRing className="h-5 w-5" />
              {hasNewNotifications && (
                <span className="absolute -top-1 -right-1 h-3 w-3 bg-destructive rounded-full" />
              )}
            </Button>
            
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-card border rounded-md shadow-lg z-10">
                <div className="p-3 border-b">
                  <h3 className="font-medium">Notifications</h3>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length > 0 ? (
                    notifications.map(notification => (
                      <div 
                        key={notification.id} 
                        className={`p-3 border-b hover:bg-accent cursor-pointer ${!notification.read ? 'bg-accent/10' : ''}`}
                        onClick={() => handleMarkAsRead(notification.id)}
                      >
                        <div className="flex justify-between">
                          <span className={`text-xs ${notification.status === 'approved' ? 'text-green-500' : 'text-red-500'}`}>
                            {notification.status === 'approved' ? 'Approved' : 'Rejected'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {notification.timestamp ? format(new Date(notification.timestamp), 'MMM d, h:mm a') : ''}
                          </span>
                        </div>
                        <p className="text-sm mt-1">{notification.message}</p>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-muted-foreground">
                      No notifications
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Today's Attendance</h3>
            <div className="space-y-4">
              <ClockInOutButton onSuccess={handleDataRefresh} />
              
              {todayAttendance && (
                <div className="mt-2 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Status:</span>
                    <span className="font-medium text-foreground capitalize">
                      {todayAttendance.status || 'Not recorded'}
                    </span>
                  </div>
                  
                  {todayAttendance.clock_in && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>Check in:</span>
                      <span className="font-medium text-foreground">
                        {format(parseISO(todayAttendance.clock_in), 'h:mm a')}
                      </span>
                    </div>
                  )}
                  
                  {todayAttendance.clock_out && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>Check out:</span>
                      <span className="font-medium text-foreground">
                        {format(parseISO(todayAttendance.clock_out), 'h:mm a')}
                      </span>
                    </div>
                  )}
                  
                  <div className="flex justify-between text-muted-foreground">
                    <span>Hours:</span>
                    <span className="font-medium text-foreground">
                      {calculateWorkingHours()}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">This Week</h3>
            <div className="flex items-center mt-2">
              <Calendar className="h-5 w-5 text-primary mr-2" />
              <span>View weekly summary in the History tab</span>
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Pending Approval</h3>
            <div className="flex items-center mt-2">
              <FileClock className="h-5 w-5 text-amber-500 mr-2" />
              <span>Submit your timesheet for approval</span>
            </div>
          </div>
        </div>
        
        <Tabs defaultValue="submit">
          <TabsList className="grid grid-cols-3 w-full max-w-md mb-4">
            <TabsTrigger value="submit">
              <FileText className="h-4 w-4 mr-2" />
              Submit
            </TabsTrigger>
            <TabsTrigger value="attendance">
              <Calendar className="h-4 w-4 mr-2" />
              Attendance
            </TabsTrigger>
            <TabsTrigger value="history">
              <Clock className="h-4 w-4 mr-2" />
              Timesheets
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="submit" className="mt-0">
            <TimesheetForm onSuccess={handleDataRefresh} />
          </TabsContent>
          
          <TabsContent value="attendance" className="mt-0">
            <AttendanceHistory refreshTrigger={refreshTrigger} />
          </TabsContent>
          
          <TabsContent value="history" className="mt-0">
            <TimesheetHistory refreshTrigger={refreshTrigger} onReapply={handleDataRefresh} />
          </TabsContent>
        </Tabs>
        
        {isAdmin && (
          <Card>
            <CardHeader>
              <CardTitle>Admin Actions</CardTitle>
              <CardDescription>
                Review and approve timesheets submitted by managers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                As an admin, you can review and approve/reject timesheets submitted by managers. 
                Use the Timesheets tab to view all submissions.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </PageLayout>
  );
};

export default TimesheetPage;
