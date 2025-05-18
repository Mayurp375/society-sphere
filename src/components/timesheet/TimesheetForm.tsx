
import { useState, useEffect } from 'react';
import { FileClock, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { format, parseISO, differenceInHours, differenceInMinutes } from 'date-fns';
import { Timesheet, Attendance } from '@/lib/database.types';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

interface TimesheetFormProps {
  onSuccess: () => void;
  displayMode?: 'card' | 'plain';
}

const TimesheetForm = ({ onSuccess, displayMode = 'card' }: TimesheetFormProps) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [hoursWorked, setHoursWorked] = useState('0');
  const [tasksCompleted, setTasksCompleted] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [attendanceData, setAttendanceData] = useState<Attendance | null>(null);
  
  useEffect(() => {
    if (user?.id && selectedDate) {
      fetchAttendanceForDate(format(selectedDate, 'yyyy-MM-dd'));
    }
  }, [user?.id, selectedDate]);
  
  const fetchAttendanceForDate = async (dateStr: string) => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', dateStr)
        .single();
      
      if (error) {
        if (error.code !== 'PGRST116') { // Not found error
          console.error('Error fetching attendance:', error);
        }
        setAttendanceData(null);
        setHoursWorked('0');
        return;
      }
      
      setAttendanceData(data as Attendance);
      
      // Calculate hours if both clock_in and clock_out exist
      if (data.clock_in && data.clock_out) {
        const clockIn = new Date(data.clock_in);
        const clockOut = new Date(data.clock_out);
        
        // Calculate precise hours with minutes
        const diffMs = clockOut.getTime() - clockIn.getTime();
        const diffMins = diffMs / (1000 * 60);
        const hours = Math.floor(diffMins / 60);
        const minutes = diffMins % 60;
        
        // Format as decimal hours (e.g., 8.5 for 8 hours and 30 minutes)
        const decimalHours = hours + (minutes / 60);
        setHoursWorked(decimalHours.toFixed(2));
        
        console.log(`Hours calculated: ${hours}h ${minutes}m (${decimalHours.toFixed(2)} hours)`);
      } else {
        setHoursWorked('0');
      }
    } catch (error) {
      console.error('Error:', error);
      setAttendanceData(null);
      setHoursWorked('0');
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.id) return;
    
    try {
      setIsLoading(true);
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      
      if (!attendanceData) {
        toast.error('No attendance record found for the selected date');
        return;
      }
      
      // Check if a timesheet already exists for the selected date
      const { data: existingTimesheet, error: fetchError } = await supabase
        .from('timesheets')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', formattedDate)
        .single();
      
      if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;
      
      if (existingTimesheet) {
        // Update existing timesheet
        const { error } = await supabase
          .from('timesheets')
          .update({
            hours_worked: Number(hoursWorked),
            tasks_completed: tasksCompleted,
            status: 'pending',
            updated_at: new Date().toISOString()
          })
          .eq('id', existingTimesheet.id);
        
        if (error) throw error;
        
        toast.success('Timesheet updated successfully!');
      } else {
        // Create new timesheet
        const { error } = await supabase
          .from('timesheets')
          .insert({
            user_id: user.id,
            date: formattedDate,
            hours_worked: Number(hoursWorked),
            tasks_completed: tasksCompleted,
            status: 'pending'
          });
        
        if (error) throw error;
        
        toast.success('Timesheet submitted successfully!');
      }
      
      // Reset form
      setTasksCompleted('');
      onSuccess();
    } catch (error) {
      console.error('Error submitting timesheet:', error);
      toast.error('Failed to submit timesheet');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Function to format the time display for better readability
  const formatTimeDisplay = (isoTime: string) => {
    try {
      return format(parseISO(isoTime), 'h:mm a');
    } catch (e) {
      console.error('Error formatting time:', e);
      return 'Invalid time';
    }
  };
  
  const formContent = (
    <>
      <div className="space-y-4">
        <div>
          <Label htmlFor="date">Select Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  "px-4 py-2 h-10"
                )}
              >
                <Calendar className="h-4 w-4 mr-2" />
                {selectedDate ? format(selectedDate, 'MMMM d, yyyy') : 'Select date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                disabled={(date) => date > new Date()}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
          {!attendanceData && <p className="text-sm text-destructive mt-1">No attendance record found for this date</p>}
        </div>
        <div>
          <Label htmlFor="hours">Hours Worked</Label>
          <Input
            id="hours"
            type="number"
            min="0"
            max="24"
            step="0.01"
            value={hoursWorked}
            onChange={(e) => setHoursWorked(e.target.value)}
            required
            disabled={!attendanceData}
          />
          <p className="text-xs text-muted-foreground mt-1">
            {attendanceData && attendanceData.clock_in ? (
              <>
                Calculated from check-in/out: 
                <span className="font-medium ml-1">
                  {formatTimeDisplay(attendanceData.clock_in)} - {attendanceData.clock_out ? formatTimeDisplay(attendanceData.clock_out) : 'N/A'}
                </span>
              </>
            ) : (
              'Hours will be calculated from your attendance record'
            )}
          </p>
        </div>
        <div>
          <Label htmlFor="tasks">Tasks Completed</Label>
          <Textarea
            id="tasks"
            rows={5}
            placeholder="Describe the tasks you completed on this date..."
            value={tasksCompleted}
            onChange={(e) => setTasksCompleted(e.target.value)}
            required
            disabled={!attendanceData}
          />
        </div>
      </div>
      <div className={displayMode === 'card' ? '' : 'mt-6'}>
        <Button 
          type="submit" 
          className="w-full" 
          disabled={isLoading || !attendanceData}
        >
          <FileClock className="h-4 w-4 mr-2" />
          {isLoading ? 'Submitting...' : 'Submit Timesheet'}
        </Button>
      </div>
    </>
  );
  
  if (displayMode === 'card') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Submit Daily Timesheet</CardTitle>
          <CardDescription>
            Record your hours and tasks completed for the selected date
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent>{formContent}</CardContent>
          <CardFooter>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading || !attendanceData}
            >
              <FileClock className="h-4 w-4 mr-2" />
              {isLoading ? 'Submitting...' : 'Submit Timesheet'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    );
  }
  
  return (
    <form onSubmit={handleSubmit}>
      {formContent}
    </form>
  );
};

export default TimesheetForm;
