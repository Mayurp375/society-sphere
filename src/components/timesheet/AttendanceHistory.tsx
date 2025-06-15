import { useState, useEffect } from 'react';
import { CalendarCheck, CalendarX, Calendar, Filter } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { format, parseISO, differenceInMinutes, startOfMonth, endOfMonth } from 'date-fns';
import { Attendance } from '@/lib/database.types';
import { calculateTotalWorkingHours, formatWorkingHours } from '@/lib/utils';

interface AttendanceHistoryProps {
  refreshTrigger: number;
}

interface ExtendedAttendance extends Attendance {
  total_minutes_worked: number;
  multiple_entries: boolean;
}

const AttendanceHistory = ({ refreshTrigger }: AttendanceHistoryProps) => {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState<ExtendedAttendance[]>([]);
  const [filteredAttendance, setFilteredAttendance] = useState<ExtendedAttendance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'absent'>('all');
  const [showCalendar, setShowCalendar] = useState(false);
  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  
  useEffect(() => {
    const fetchAttendance = async () => {
      if (!user?.id) return;
      
      try {
        setIsLoading(true);
        
        const { data, error } = await supabase
          .from('attendance')
          .select('*')
          .order('date', { ascending: false });
        
        if (error) throw error;
        
        // Process data to combine multiple entries for the same day
        const processedData = processDailyAttendance(data as Attendance[]);
        setAttendance(processedData);
      } catch (error) {
        console.error('Error fetching attendance:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAttendance();
  }, [user?.id, refreshTrigger]);
  
  // Filter attendance based on selected month and status
  useEffect(() => {
    let filtered = attendance;

    // Filter by month
    const monthStart = startOfMonth(selectedMonth);
    const monthEnd = endOfMonth(selectedMonth);
    
    filtered = filtered.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate >= monthStart && recordDate <= monthEnd;
    });

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(record => record.status === statusFilter);
    }

    setFilteredAttendance(filtered);
  }, [attendance, selectedMonth, statusFilter]);
  
  // Process daily attendance records to handle multiple check-ins/outs
  const processDailyAttendance = (records: Attendance[]): ExtendedAttendance[] => {
    // Group records by date
    const groupedByDate: { [key: string]: Attendance[] } = {};
    
    records.forEach(record => {
      const dateKey = record.date;
      if (!groupedByDate[dateKey]) {
        groupedByDate[dateKey] = [];
      }
      groupedByDate[dateKey].push(record);
    });
    
    // For each day, combine records if there are multiple entries
    return Object.keys(groupedByDate).map(date => {
      const dayRecords = groupedByDate[date];
      
      if (dayRecords.length === 1) {
        // If only one record for the day, calculate minutes worked and return it
        const record = dayRecords[0];
        const minutesWorked = (record.clock_in && record.clock_out) ?
          differenceInMinutes(new Date(record.clock_out), new Date(record.clock_in)) : 0;
        
        return {
          ...record,
          total_minutes_worked: minutesWorked > 0 ? minutesWorked : 0,
          multiple_entries: false
        } as ExtendedAttendance;
      }
      
      // Multiple records for the day - find first check-in and last check-out
      let firstCheckIn: string | null = null;
      let lastCheckOut: string | null = null;
      let totalMinutesWorked = 0;
      
      // Sort records by clock_in time
      const sortedRecords = [...dayRecords].sort((a, b) => {
        if (!a.clock_in) return 1;
        if (!b.clock_in) return -1;
        return new Date(a.clock_in).getTime() - new Date(b.clock_in).getTime();
      });
      
      // Find the first check-in time
      for (const record of sortedRecords) {
        if (record.clock_in && (!firstCheckIn || new Date(record.clock_in) < new Date(firstCheckIn))) {
          firstCheckIn = record.clock_in;
        }
      }
      
      // Find the last check-out time
      for (const record of sortedRecords) {
        if (record.clock_out && (!lastCheckOut || new Date(record.clock_out) > new Date(lastCheckOut))) {
          lastCheckOut = record.clock_out;
        }
      }
      
      // Calculate total working time for all complete check-in/out pairs
      sortedRecords.forEach(record => {
        if (record.clock_in && record.clock_out) {
          const minutesWorked = differenceInMinutes(
            new Date(record.clock_out),
            new Date(record.clock_in)
          );
          totalMinutesWorked += minutesWorked > 0 ? minutesWorked : 0;
        }
      });
      
      // Create a combined record
      return {
        ...sortedRecords[0], // Base properties from the first record
        id: sortedRecords[0].id, // Keep the ID of the first record
        clock_in: firstCheckIn, // First check-in of the day
        clock_out: lastCheckOut, // Last check-out of the day
        total_minutes_worked: totalMinutesWorked, // Total minutes worked
        multiple_entries: true // Flag to indicate this is a combined record
      } as ExtendedAttendance;
    });
  };
  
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
  
  const calculateWorkingHours = (record: ExtendedAttendance) => {
    // If we have total_minutes_worked from multiple entries processing
    if (typeof record.total_minutes_worked === 'number') {
      const hours = Math.floor(record.total_minutes_worked / 60);
      const minutes = record.total_minutes_worked % 60;
      return `${hours}h ${minutes}m${record.multiple_entries ? ' (multiple entries)' : ''}`;
    }
    
    // Standard calculation for a single entry
    if (record.clock_in && record.clock_out) {
      const minutesWorked = differenceInMinutes(
        new Date(record.clock_out),
        new Date(record.clock_in)
      );
      
      if (minutesWorked <= 0) return 'Invalid time';
      
      const hours = Math.floor(minutesWorked / 60);
      const minutes = minutesWorked % 60;
      return `${hours}h ${minutes}m`;
    }
    
    return 'N/A';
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
          View your attendance records with filters
        </CardDescription>
        
        {/* Filter Controls */}
        <div className="flex flex-reow items-center justify-between mt-4">
          {/* Month/Year Picker */}
          <Popover open={showCalendar} onOpenChange={setShowCalendar}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="justify-start text-left font-normal">
                <Calendar className="mr-2 h-4 w-4" />
                {format(selectedMonth, 'MMMM yyyy')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-4" align="start">
              <div className="flex gap-2 items-center">
                {/* Month Selector */}
                <select
                  className="border rounded px-2 py-1"
                  value={selectedMonth.getMonth()}
                  onChange={e => {
                    const newMonth = parseInt(e.target.value, 10);
                    setSelectedMonth(new Date(selectedMonth.getFullYear(), newMonth, 1));
                  }}
                >
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <option key={idx} value={idx}>
                      {format(new Date(2000, idx, 1), 'MMMM')}
                    </option>
                  ))}
                </select>
                {/* Year Selector */}
                <select
                  className="border rounded px-2 py-1"
                  value={selectedMonth.getFullYear()}
                  onChange={e => {
                    const newYear = parseInt(e.target.value, 10);
                    setSelectedMonth(new Date(newYear, selectedMonth.getMonth(), 1));
                  }}
                >
                  {Array.from({ length: 5 }).map((_, idx) => {
                    const year = new Date().getFullYear() - 4 + idx;
                    return (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    );
                  })}
                </select>
                <Button
                  size="sm"
                  className="ml-2"
                  onClick={() => setShowCalendar(false)}
                >
                  OK
                </Button>
              </div>
            </PopoverContent>
          </Popover>
          
          <div className="flex gap-1">
            <Button
              variant={statusFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter('all')}
            >
              <Filter className="mr-1 h-3 w-3" />
              All
            </Button>
            <Button
              variant={statusFilter === 'present' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter('present')}
              className={statusFilter === 'present' ? 'bg-green-600 hover:bg-green-700' : ''}
            >
              <CalendarCheck className="mr-1 h-3 w-3" />
              Present
            </Button>
            <Button
              variant={statusFilter === 'absent' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter('absent')}
              className={statusFilter === 'absent' ? 'bg-red-600 hover:bg-red-700' : ''}
            >
              <CalendarX className="mr-1 h-3 w-3" />
              Absent
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-4">
            {filteredAttendance.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CalendarX className="h-12 w-12 mx-auto mb-4" />
                <p>No attendance records found for the selected filters.</p>
              </div>
            ) : (
              filteredAttendance.map((record) => (
                <div 
                  key={record.id} 
                  className="border rounded-lg p-4 space-y-2"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium">
                        {format(new Date(record.date), 'MMMM d, yyyy')}
                      </h4>
                    </div>
                    {getStatusBadge(record.status)}
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2">
                    {record.clock_in && (
                      <div>
                        <span className="text-sm text-muted-foreground">First Clock In:</span>
                        <p>{format(parseISO(record.clock_in), 'h:mm a')}</p>
                      </div>
                    )}
                    
                    {record.clock_out && (
                      <div>
                        <span className="text-sm text-muted-foreground">Last Clock Out:</span>
                        <p>{format(parseISO(record.clock_out), 'h:mm a')}</p>
                      </div>
                    )}
                    
                    <div>
                      <span className="text-sm text-muted-foreground">Hours Worked:</span>
                      <p>{calculateWorkingHours(record)}</p>
                    </div>
                  </div>
                  
                  {record.multiple_entries && (
                    <div className="text-xs text-muted-foreground mt-2">
                      This record combines multiple check-ins and check-outs for the day.
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default AttendanceHistory;
