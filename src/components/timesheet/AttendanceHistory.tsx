
import { useState, useEffect } from 'react';
import { CalendarCheck, CalendarX } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { Attendance } from '@/lib/database.types';

interface AttendanceHistoryProps {
  refreshTrigger: number;
}

const AttendanceHistory = ({ refreshTrigger }: AttendanceHistoryProps) => {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  
  useEffect(() => {
    const fetchAttendance = async () => {
      if (!user?.id) return;
      
      try {
        setIsLoading(true);
        
        let query = supabase
          .from('attendance')
          .select(`
            *,
            user:user_id(id, name)
          `)
          .order('date', { ascending: false });
        
        // If not admin, only show user's own attendance
        if (!isAdmin) {
          query = query.eq('user_id', user.id);
        }
        
        const { data, error } = await query;
        
        if (error) throw error;
        
        setAttendance(data || []);
      } catch (error) {
        console.error('Error fetching attendance:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAttendance();
  }, [user?.id, isAdmin, refreshTrigger]);
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return <Badge className="bg-green-500">Present</Badge>;
      case 'absent':
        return <Badge className="bg-destructive">Absent</Badge>;
      case 'half-day':
        return <Badge className="bg-amber-500">Half Day</Badge>;
      case 'leave':
        return <Badge className="bg-blue-500">Leave</Badge>;
      default:
        return <Badge className="bg-gray-500">Unknown</Badge>;
    }
  };
  
  if (isLoading) {
    return <div className="text-center py-8">Loading attendance history...</div>;
  }
  
  if (attendance.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Attendance History</CardTitle>
          <CardDescription>
            No attendance records found
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-8 text-muted-foreground">
          <CalendarX className="h-12 w-12 mx-auto mb-4" />
          <p>No attendance records found. Clock in to mark your attendance.</p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Attendance History</CardTitle>
        <CardDescription>
          View your recent attendance records
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {attendance.map((record) => (
            <div 
              key={record.id} 
              className="border rounded-lg p-4 space-y-2"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-medium">
                    {format(parseISO(record.date), 'MMMM d, yyyy')}
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {(record as any).user?.name || 'Unknown'}
                  </p>
                </div>
                {getStatusBadge(record.status)}
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                {record.clock_in && (
                  <div>
                    <span className="text-sm text-muted-foreground">Clock In:</span>
                    <p>{format(parseISO(record.clock_in), 'h:mm a')}</p>
                  </div>
                )}
                
                {record.clock_out && (
                  <div>
                    <span className="text-sm text-muted-foreground">Clock Out:</span>
                    <p>{format(parseISO(record.clock_out), 'h:mm a')}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default AttendanceHistory;
