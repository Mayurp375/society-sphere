
import { useState, useEffect } from 'react';
import { Clock, Timer, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { format, differenceInSeconds } from 'date-fns';
import { Attendance } from '@/lib/database.types';
import { UserRole } from '@/lib/types';

interface ClockInOutButtonProps {
  onSuccess: () => void;
  compact?: boolean;
}

const ClockInOutButton = ({ onSuccess, compact = false }: ClockInOutButtonProps) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [clockInTime, setClockInTime] = useState<Date | null>(null);
  const [attendanceId, setAttendanceId] = useState<string | null>(null);
  
  // Check if the user is a Manager
  const isManager = user?.role === UserRole.MANAGER;
  
  useEffect(() => {
    // Only run for managers
    if (!isManager) return;
    
    // Restore clock-in state from localStorage
    const storedClockInState = localStorage.getItem('clockInState');
    if (storedClockInState) {
      const parsedState = JSON.parse(storedClockInState);
      setIsClockedIn(parsedState.isClockedIn);
      setAttendanceId(parsedState.attendanceId);
      
      if (parsedState.isClockedIn && parsedState.clockInTime) {
        const startTime = new Date(parsedState.clockInTime);
        setClockInTime(startTime);
        // Calculate elapsed time since clock in
        const secondsElapsed = differenceInSeconds(new Date(), startTime);
        setElapsedTime(secondsElapsed);
      }
    } else {
      // Check if already clocked in from database
      checkTodayAttendance();
    }

    // Set up end-of-day check for auto checkout
    const checkEndOfDay = () => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();

      // If it's 11:59 PM and user is still clocked in, force clock out as "Not Marked"
      if (hours === 23 && minutes === 59 && isClockedIn) {
        handleAutoClockOut();
      }
    };

    // Check every minute
    const endOfDayInterval = setInterval(checkEndOfDay, 60000);
    
    return () => {
      clearInterval(endOfDayInterval);
    };
  }, [user?.id, isManager, isClockedIn]);
  
  // Check if already clocked in for today
  const checkTodayAttendance = async () => {
    if (!user?.id || !isManager) return;
    
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      
      // Get all attendance records for today
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // If there are records for today
      if (data && data.length > 0) {
        // Check the most recent record
        const latestRecord = data[0];
        
        // If the latest record has a clock_in but no clock_out, user is still clocked in
        if (latestRecord.clock_in && !latestRecord.clock_out) {
          setAttendanceId(latestRecord.id);
          setIsClockedIn(true);
          const startTime = new Date(latestRecord.clock_in);
          setClockInTime(startTime);
          
          // Calculate elapsed time since clock in
          const secondsElapsed = differenceInSeconds(new Date(), startTime);
          setElapsedTime(secondsElapsed);
          
          // Save to localStorage
          saveClockInState(true, latestRecord.id, startTime.toISOString());
        } else {
          // User has completed their last clock in/out cycle
          setIsClockedIn(false);
          setAttendanceId(null);
          saveClockInState(false, null, null);
        }
      }
    } catch (error) {
      console.error('Error checking attendance:', error);
    }
  };
  
  // Handle automatic clock out at end of day
  const handleAutoClockOut = async () => {
    if (!user?.id || !isManager || !attendanceId) return;
    
    try {
      const now = new Date().toISOString();
      
      // Mark as absent since checkout wasn't done properly
      const { error } = await supabase
        .from('attendance')
        .update({
          clock_out: now,
          status: 'absent',
          // Add a note that this was auto-closed
          notes: 'Not Marked - System auto checkout at end of day'
        })
        .eq('id', attendanceId);
      
      if (error) throw error;
      
      // Update local state
      setIsClockedIn(false);
      setClockInTime(null);
      setAttendanceId(null);
      
      // Clear localStorage
      localStorage.removeItem('clockInState');
      
      console.log('Auto checkout completed at end of day');
    } catch (error) {
      console.error('Error with auto checkout:', error);
    }
  };
  
  // Save clock-in state to localStorage
  const saveClockInState = (
    isClockedIn: boolean, 
    attendanceId: string | null, 
    clockInTime: string | null
  ) => {
    localStorage.setItem('clockInState', JSON.stringify({
      isClockedIn,
      attendanceId,
      clockInTime
    }));
  };
  
  // Timer effect
  useEffect(() => {
    let interval: number | undefined;
    
    if (isClockedIn) {
      interval = window.setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isClockedIn]);
  
  const formatElapsedTime = () => {
    const hours = Math.floor(elapsedTime / 3600);
    const minutes = Math.floor((elapsedTime % 3600) / 60);
    const seconds = elapsedTime % 60;
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };
  
  const getHoursWorked = () => {
    const hours = elapsedTime / 3600;
    return hours.toFixed(2);
  };
  
  const handleClockInOut = async () => {
    if (!user?.id || !isManager) return;
    
    try {
      setIsLoading(true);
      const today = format(new Date(), 'yyyy-MM-dd');
      const now = new Date().toISOString();
      
      if (!isClockedIn) {
        // Check In - Always create a new attendance record
        const { data, error } = await supabase
          .from('attendance')
          .insert({
            user_id: user.id,
            date: today,
            clock_in: now,
            status: 'present'
          })
          .select();
        
        if (error) {
          throw error;
        }
        
        if (data && data.length > 0) {
          setAttendanceId(data[0].id);
          
          // Save to localStorage
          saveClockInState(true, data[0].id, now);
          
          toast.success('Checked in successfully!');
          setIsClockedIn(true);
          setClockInTime(new Date());
          setElapsedTime(0);
        } else {
          // Mark as absent if check in fails
          await supabase
            .from('attendance')
            .insert({
              user_id: user.id,
              date: today,
              status: 'absent',
              notes: 'Failed to check in properly'
            });
          
          toast.error('Check in failed. Marked as absent.');
        }
      } else {
        // Check Out - Update the current attendance record
        if (attendanceId) {
          const { error } = await supabase
            .from('attendance')
            .update({
              clock_out: now
            })
            .eq('id', attendanceId);
          
          if (error) {
            // If checkout fails, mark as absent
            await supabase
              .from('attendance')
              .update({
                status: 'absent',
                notes: 'Failed to check out properly'
              })
              .eq('id', attendanceId);
              
            toast.error('Check out failed. Marked as absent.');
            throw error;
          }
          
          toast.success(`Checked out successfully! You worked ${getHoursWorked()} hours`);
          setIsClockedIn(false);
          setClockInTime(null);
          setAttendanceId(null);
          
          // Clear localStorage
          localStorage.removeItem('clockInState');
        }
      }
      
      onSuccess();
    } catch (error) {
      console.error('Error updating attendance:', error);
      toast.error('Failed to update attendance');
      
      // Mark as absent if there was an error
      try {
        const today = format(new Date(), 'yyyy-MM-dd');
        
        if (attendanceId) {
          // Update existing record to absent
          await supabase
            .from('attendance')
            .update({
              status: 'absent',
              notes: 'Error occurred during check in/out'
            })
            .eq('id', attendanceId);
        } else {
          // Create new absent record
          await supabase
            .from('attendance')
            .insert({
              user_id: user.id,
              date: today,
              status: 'absent',
              notes: 'Error occurred during check in/out'
            });
        }
      } catch (backupError) {
        console.error('Error creating backup absent record:', backupError);
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  // Don't render if user is not a manager
  if (!isManager) {
    return null;
  }
  
  // Compact version for header
  if (compact) {
    return (
      <div className="flex items-center">
        <Button 
          onClick={handleClockInOut} 
          disabled={isLoading}
          variant={isClockedIn ? "destructive" : "default"}
          size="sm"
          className="mr-2 flex items-center gap-1"
        >
          {isLoading ? (
            <Clock className="h-4 w-4 animate-spin" />
          ) : isClockedIn ? (
            <>
              <XCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Out</span>
            </>
          ) : (
            <>
              <CheckCircle className="h-4 w-4" />
              <span className="hidden sm:inline">In</span>
            </>
          )}
        </Button>
        
        {isClockedIn && (
          <span className="text-xs font-mono hidden sm:inline-block">{formatElapsedTime()}</span>
        )}
      </div>
    );
  }
  
  // Regular version for timesheet page
  return (
    <div className="space-y-2">
      <Button 
        onClick={handleClockInOut} 
        disabled={isLoading}
        variant={isClockedIn ? "destructive" : "default"}
        className="w-full"
      >
        {isLoading ? (
          <Clock className="h-4 w-4 animate-spin mr-2" />
        ) : isClockedIn ? (
          <>
            <XCircle className="h-4 w-4 mr-2" />
            Check Out
          </>
        ) : (
          <>
            <CheckCircle className="h-4 w-4 mr-2" />
            Check In
          </>
        )}
      </Button>
      
      {isClockedIn && (
        <div className="flex items-center justify-center p-2 bg-slate-100 dark:bg-slate-800 rounded">
          <Timer className="h-4 w-4 text-primary mr-2" />
          <span className="font-mono">{formatElapsedTime()}</span>
        </div>
      )}
    </div>
  );
};

export default ClockInOutButton;
