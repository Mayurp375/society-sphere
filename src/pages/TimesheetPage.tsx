import { useState, useEffect } from 'react';
import { Clock, Calendar, FileText, FileClock, BellRing, FileEdit } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PageLayout from '@/components/layout/PageLayout';
import ClockInOutButton from '@/components/timesheet/ClockInOutButton';
import TimesheetForm from '@/components/timesheet/TimesheetForm';
import TimesheetHistory from '@/components/timesheet/TimesheetHistory';
import AttendanceHistory from '@/components/timesheet/AttendanceHistory';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button'; 
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { differenceInHours, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar as DayPickerCalendar } from '@/components/ui/calendar';

interface Notification {
  id: string;
  type: string;
  status: string;
  date: string;
  message: string;
  timestamp: string;
  read: boolean;
}

const TimesheetPage = () => {
  const { user } = useAuth();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showTimesheetModal, setShowTimesheetModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedAttendance, setSelectedAttendance] = useState<any>(null);
  const [regularizationReason, setRegularizationReason] = useState('');
  const [isSubmittingRegularization, setIsSubmittingRegularization] = useState(false);
  const [regularizationCheckIn, setRegularizationCheckIn] = useState('');
  const [regularizationCheckOut, setRegularizationCheckOut] = useState('');
  
  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  
  const handleDataRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
    setShowTimesheetModal(false);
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

  // Fetch attendance for selected date
  useEffect(() => {
    const fetchAttendanceForDate = async () => {
      if (!user?.id || !selectedDate) return;
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', dateStr)
        .maybeSingle();
      if (!error) setSelectedAttendance(data);
      else setSelectedAttendance(null);
    };
    if (selectedDate) fetchAttendanceForDate();
  }, [selectedDate, user?.id]);

  // Regularization submit handler (updated for check-in/out)
  const handleRegularize = async () => {
    if (!user?.id || !selectedDate || !regularizationReason || !regularizationCheckIn || !regularizationCheckOut) return;
    setIsSubmittingRegularization(true);
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    // Insert or update a regularization request (adjust table/fields as per your schema)
    const { error } = await supabase
      .from('attendance_regularization')
      .insert({
        user_id: user.id,
        date: dateStr,
        reason: regularizationReason,
        status: 'pending',
        requested_at: new Date().toISOString(),
        check_in: regularizationCheckIn,
        check_out: regularizationCheckOut,
      });
    setIsSubmittingRegularization(false);
    if (!error) {
      toast.success('Regularization request submitted');
      setRegularizationReason('');
      setRegularizationCheckIn('');
      setRegularizationCheckOut('');
      setShowCalendarModal(false);
    } else {
      toast.error('Failed to submit regularization');
    }
  };
  
  // Attendance map for calendar dots
  const [attendanceMap, setAttendanceMap] = useState<{ [date: string]: 'present' | 'absent' }>({});

  // Fetch attendance for the month for calendar dots
  useEffect(() => {
    if (!user?.id) return;
    const fetchMonthAttendance = async () => {
      const start = new Date();
      start.setDate(1);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
      const startStr = format(start, 'yyyy-MM-dd');
      const endStr = format(end, 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('attendance')
        .select('date,status')
        .eq('user_id', user.id)
        .gte('date', startStr)
        .lte('date', endStr);
      if (!error && data) {
        const map: { [date: string]: 'present' | 'absent' } = {};
        data.forEach((row: any) => {
          if (row.status && row.status.toLowerCase() === 'present') {
            map[row.date] = 'present';
          } else {
            map[row.date] = 'absent';
          }
        });
        setAttendanceMap(map);
      }
    };
    fetchMonthAttendance();
  }, [user?.id, refreshTrigger]);
  
  return (
    <PageLayout title="Timesheet" icon={<Clock className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            Track and manage work hours, attendance, and timesheets.
          </p>
          
          <div className="flex gap-2">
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
            
            <Dialog open={showTimesheetModal} onOpenChange={setShowTimesheetModal}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <FileEdit className="h-4 w-4 mr-2" />
                  Submit Timesheet
                </Button>
              </DialogTrigger>
              <DialogContent size="lg">
                <DialogHeader>
                  <DialogTitle>Submit Daily Timesheet</DialogTitle>
                </DialogHeader>
                <TimesheetForm onSuccess={handleDataRefresh} displayMode="plain" />
              </DialogContent>
            </Dialog>
            
            <Button variant="outline" onClick={() => setShowCalendarModal(true)}>
              <Calendar className="h-4 w-4 mr-2" />
              Attendance Calendar
            </Button>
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
        
        <Tabs defaultValue="attendance">
          <TabsList className="grid grid-cols-2 w-full max-w-md mb-4">
            <TabsTrigger value="attendance">
              <Calendar className="h-4 w-4 mr-2" />
              Attendance
            </TabsTrigger>
            <TabsTrigger value="history">
              <Clock className="h-4 w-4 mr-2" />
              Timesheets
            </TabsTrigger>
          </TabsList>
          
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

      {/* Calendar Modal for Attendance View & Regularization */}
      <Dialog open={showCalendarModal} onOpenChange={setShowCalendarModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Attendance Calendar & Regularization</DialogTitle>
          </DialogHeader>
          <div>
            <DayPickerCalendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              disabled={date => date > new Date()}
              modifiers={{
                present: Object.keys(attendanceMap)
                  .filter(date => attendanceMap[date] === 'present')
                  .map(date => new Date(date)),
                absent: Object.keys(attendanceMap)
                  .filter(date => attendanceMap[date] === 'absent')
                  .map(date => new Date(date)),
              }}
              modifiersClassNames={{
                present: '',
                absent: '',
              }}
              components={{
                DayContent: (props) => {
                  const date = props.date;
                  const dateStr = format(date, 'yyyy-MM-dd');
                  const status = attendanceMap[dateStr];
                  return (
                    <div className="flex flex-col items-center">
                      <span>{date.getDate()}</span>
                      {status === 'present' && (
                        <span className="w-2 h-2 rounded-full bg-green-500 mt-0.5" />
                      )}
                      {status === 'absent' && (
                        <span className="w-2 h-2 rounded-full bg-red-500 mt-0.5" />
                      )}
                    </div>
                  );
                }
              }}
            />
            {selectedDate && (
              <div className="mt-4">
                <div>
                  <strong>Date:</strong> {format(selectedDate, 'yyyy-MM-dd')}
                </div>
                {selectedAttendance ? (
                  <div>
                    <div>Status: <span className="font-medium">{selectedAttendance.status}</span></div>
                    <div>
                      {selectedAttendance.clock_in && (
                        <span>Check in: {format(parseISO(selectedAttendance.clock_in), 'h:mm a')}</span>
                      )}
                      {selectedAttendance.clock_out && (
                        <span> | Check out: {format(parseISO(selectedAttendance.clock_out), 'h:mm a')}</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-destructive mt-2">No attendance found for this date.</div>
                )}
                {/* Regularization form if absent */}
                {!selectedAttendance && (
                  <div className="mt-4 space-y-2">
                    <textarea
                      className="w-full border rounded p-2"
                      placeholder="Reason for regularization"
                      value={regularizationReason}
                      onChange={e => setRegularizationReason(e.target.value)}
                      rows={3}
                    />
                    <div className="flex gap-2">
                      <div className="flex flex-col flex-1">
                        <label className="text-xs mb-1">Check-in Time</label>
                        <input
                          type="time"
                          className="border rounded px-2 py-1"
                          value={regularizationCheckIn}
                          onChange={e => setRegularizationCheckIn(e.target.value)}
                        />
                      </div>
                      <div className="flex flex-col flex-1">
                        <label className="text-xs mb-1">Check-out Time</label>
                        <input
                          type="time"
                          className="border rounded px-2 py-1"
                          value={regularizationCheckOut}
                          onChange={e => setRegularizationCheckOut(e.target.value)}
                        />
                      </div>
                    </div>
                    <Button
                      className="mt-2"
                      onClick={handleRegularize}
                      disabled={
                        isSubmittingRegularization ||
                        !regularizationReason ||
                        !regularizationCheckIn ||
                        !regularizationCheckOut
                      }
                    >
                      {isSubmittingRegularization ? 'Submitting...' : 'Apply Regularization'}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default TimesheetPage;
