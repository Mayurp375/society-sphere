
import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Attendance } from '@/lib/database.types';

interface ClockInOutButtonProps {
  onSuccess: () => void;
}

const ClockInOutButton = ({ onSuccess }: ClockInOutButtonProps) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [lastClockInTime, setLastClockInTime] = useState<string | null>(null);
  
  useEffect(() => {
    if (!user?.id) return;
    
    const checkClockInStatus = async () => {
      try {
        const today = format(new Date(), 'yyyy-MM-dd');
        
        // Check if there's an attendance record for today
        const { data, error } = await supabase
          .from('attendance')
          .select('*')
          .eq('user_id', user.id)
          .eq('date', today)
          .single();
        
        if (error && error.code !== 'PGRST116') throw error;
        
        if (data) {
          // User has a record for today
          setIsClockedIn(Boolean(data.clock_in) && !data.clock_out);
          if (data.clock_in) {
            setLastClockInTime(data.clock_in);
          }
        } else {
          // No record for today
          setIsClockedIn(false);
          setLastClockInTime(null);
        }
      } catch (error) {
        console.error('Error checking clock-in status:', error);
      }
    };
    
    checkClockInStatus();
  }, [user?.id]);
  
  const handleClockInOut = async () => {
    if (!user?.id) return;
    
    try {
      setIsLoading(true);
      const today = format(new Date(), 'yyyy-MM-dd');
      const now = new Date().toISOString();
      
      // Check if there's an attendance record for today
      const { data: existingAttendance, error: fetchError } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .single();
      
      if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;
      
      if (!isClockedIn) {
        // Clock in
        if (existingAttendance) {
          // Update existing record
          const { error } = await supabase
            .from('attendance')
            .update({
              clock_in: now,
              status: 'present'
            })
            .eq('id', existingAttendance.id);
          
          if (error) throw error;
        } else {
          // Create new record
          const { error } = await supabase
            .from('attendance')
            .insert({
              user_id: user.id,
              date: today,
              clock_in: now,
              status: 'present'
            });
          
          if (error) throw error;
        }
        
        toast.success('Clocked in successfully!');
        setIsClockedIn(true);
        setLastClockInTime(now);
      } else {
        // Clock out
        if (existingAttendance) {
          const { error } = await supabase
            .from('attendance')
            .update({
              clock_out: now
            })
            .eq('id', existingAttendance.id);
          
          if (error) throw error;
          
          toast.success('Clocked out successfully!');
          setIsClockedIn(false);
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
  
  // Format clock-in time
  const formattedClockInTime = lastClockInTime 
    ? format(new Date(lastClockInTime), 'h:mm a')
    : null;
  
  return (
    <div className="space-y-4">
      {formattedClockInTime && isClockedIn && (
        <div className="text-sm text-muted-foreground">
          You clocked in at <span className="font-medium">{formattedClockInTime}</span>
        </div>
      )}
      
      <Button 
        onClick={handleClockInOut} 
        disabled={isLoading}
        variant={isClockedIn ? "destructive" : "default"}
        className="w-full"
      >
        <Clock className="h-4 w-4 mr-2" />
        {isLoading ? 'Processing...' : (isClockedIn ? 'Clock Out' : 'Clock In')}
      </Button>
    </div>
  );
};

export default ClockInOutButton;
