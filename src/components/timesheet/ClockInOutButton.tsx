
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
}

const ClockInOutButton = ({ onSuccess }: ClockInOutButtonProps) => {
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
    if (!isManager || !user?.id) return;
    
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
  }, [user?.id, isManager]);
  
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
          console.error('Check-in error:', error);
          toast.error('Failed to check in: ' + error.message);
          return;
        }
        
        if (data && data.length > 0) {
          setAttendanceId(data[0].id);
          
          // Save to localStorage
          saveClockInState(true, data[0].id, now);
        }
        
        toast.success('Checked in successfully!');
        setIsClockedIn(true);
        setClockInTime(new Date());
        setElapsedTime(0);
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
            console.error('Check-out error:', error);
            toast.error('Failed to check out: ' + error.message);
            return;
          }
          
          toast.success(`Checked out successfully! You worked ${getHoursWorked()} hours`);
          setIsClockedIn(false);
          setClockInTime(null);
          setAttendanceId(null);
          
          // Clear localStorage
          localStorage.removeItem('clockInState');
        } else {
          toast.error('No active check-in found.');
        }
      }
      
      onSuccess();
    } catch (error) {
      console.error('Error updating attendance:', error);
      toast.error('Failed to update attendance');
    } finally {
      setIsLoading(false);
    }
  };
  
  // For smaller layouts like in header, use a more compact button design
  return (
    <div className="space-y-1">
      <Button 
        onClick={handleClockInOut} 
        disabled={isLoading}
        variant={isClockedIn ? "destructive" : "default"}
        className="w-full"
        size="sm"
      >
        {isLoading ? (
          <Clock className="h-4 w-4 animate-spin mr-1" />
        ) : isClockedIn ? (
          <>
            <XCircle className="h-4 w-4 mr-1" />
            Check Out
          </>
        ) : (
          <>
            <CheckCircle className="h-4 w-4 mr-1" />
            Check In
          </>
        )}
      </Button>
      
      {isClockedIn && (
        <div className="flex items-center justify-center p-1 bg-slate-100 dark:bg-slate-800 rounded text-xs">
          <Timer className="h-3 w-3 text-primary mr-1" />
          <span className="font-mono text-xs">{formatElapsedTime()}</span>
        </div>
      )}
    </div>
  );
};

export default ClockInOutButton;
