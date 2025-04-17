
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { User, Mail, Calendar, Phone, Briefcase, CheckCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { format } from 'date-fns';

interface ManagerDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  manager: any;
}

interface TimeSheetEntry {
  id: string;
  date: string;
  hours_worked: number;
  tasks_completed: string;
  status: string;
}

interface AttendanceEntry {
  id: string;
  date: string;
  clock_in: string | null;
  clock_out: string | null;
  status: string;
}

const ManagerDetailDialog = ({ isOpen, onClose, manager }: ManagerDetailDialogProps) => {
  const [attendance, setAttendance] = useState<AttendanceEntry[]>([]);
  const [timesheets, setTimesheets] = useState<TimeSheetEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [adminName, setAdminName] = useState('Not Available');

  useEffect(() => {
    if (manager && isOpen) {
      fetchManagerDetails();
    }
  }, [manager, isOpen]);

  const fetchManagerDetails = async () => {
    if (!manager?.id) return;
    
    setIsLoading(true);
    try {
      // Fetch admin name (upline) based on branch ID
      if (manager.branch_id) {
        const { data: adminData, error: adminError } = await supabase
          .from('auth_users')
          .select('name')
          .eq('role', 'ADMIN')
          .eq('branch_id', manager.branch_id)
          .single();
          
        if (!adminError && adminData) {
          setAdminName(adminData.name);
        }
      }
      
      // Fetch attendance data
      const { data: attendanceData, error: attendanceError } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', manager.id)
        .order('date', { ascending: false })
        .limit(10);
        
      if (attendanceError) {
        console.error('Error fetching attendance:', attendanceError);
      } else {
        setAttendance(attendanceData || []);
      }
      
      // Fetch timesheet data
      const { data: timesheetData, error: timesheetError } = await supabase
        .from('timesheets')
        .select('*')
        .eq('user_id', manager.id)
        .order('date', { ascending: false })
        .limit(10);
        
      if (timesheetError) {
        console.error('Error fetching timesheets:', timesheetError);
      } else {
        setTimesheets(timesheetData || []);
      }
    } catch (error) {
      console.error('Error fetching manager details:', error);
      toast.error('Failed to load manager details');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Manager Details</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="info" className="mt-4">
          <TabsList className="w-full">
            <TabsTrigger value="info">Basic Info</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="timesheets">Timesheets</TabsTrigger>
          </TabsList>
          
          <TabsContent value="info" className="space-y-6 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-2">
                <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-sm text-muted-foreground">Name</div>
                  <div className="font-medium">{manager?.name || 'N/A'}</div>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-sm text-muted-foreground">Email</div>
                  <div className="font-medium">{manager?.email || 'N/A'}</div>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-sm text-muted-foreground">Phone</div>
                  <div className="font-medium">{manager?.phone || 'N/A'}</div>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <Briefcase className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-sm text-muted-foreground">Role</div>
                  <div className="font-medium capitalize">{manager?.role?.toLowerCase() || 'N/A'}</div>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-sm text-muted-foreground">Admin Name</div>
                  <div className="font-medium">{adminName}</div>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-sm text-muted-foreground">Last Login</div>
                  <div className="font-medium">
                    {manager?.last_login ? format(new Date(manager.last_login), 'MMM dd, yyyy HH:mm') : 'Never'}
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="attendance" className="pt-4">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
              </div>
            ) : attendance.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No attendance records found
              </div>
            ) : (
              <div className="border rounded-md overflow-hidden">
                <table className="min-w-full divide-y divide-border">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">Status</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">Clock In</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">Clock Out</th>
                    </tr>
                  </thead>
                  <tbody className="bg-card divide-y divide-border">
                    {attendance.map((record) => (
                      <tr key={record.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {format(new Date(record.date), 'MMM dd, yyyy')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            record.status === 'present' 
                              ? 'bg-green-100 text-green-800' 
                              : record.status === 'absent' 
                              ? 'bg-red-100 text-red-800'
                              : record.status === 'half-day'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {record.clock_in ? format(new Date(record.clock_in), 'HH:mm') : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {record.clock_out ? format(new Date(record.clock_out), 'HH:mm') : 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="timesheets" className="pt-4">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
              </div>
            ) : timesheets.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No timesheet records found
              </div>
            ) : (
              <div className="border rounded-md overflow-hidden">
                <table className="min-w-full divide-y divide-border">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">Hours</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">Tasks</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-card divide-y divide-border">
                    {timesheets.map((record) => (
                      <tr key={record.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {format(new Date(record.date), 'MMM dd, yyyy')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {record.hours_worked}
                        </td>
                        <td className="px-6 py-4">
                          <div className="max-w-xs truncate">
                            {record.tasks_completed}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            record.status === 'approved' 
                              ? 'bg-green-100 text-green-800' 
                              : record.status === 'rejected' 
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default ManagerDetailDialog;
