
import { useState } from 'react';
import { Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ClockInOutButtonProps {
  onSuccess: () => void;
}

const ClockInOutButton = ({ onSuccess }: ClockInOutButtonProps) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isClockedIn, setIsClockedIn] = useState(false);
  
  const handleClockInOut = async () => {
    if (!user?.id) return;
    
    try {
      setIsLoading(true);
      const today = format(new Date(), 'yyyy-MM-dd');
      const now = new Date().toISOString();
      
      // Check if there's an attendance record for today
      const { data: existingAttendance } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();
      
      if (!isClockedIn) {
        // Clock in
        if (existingAttendance) {
          // Update existing record
          await supabase
            .from('attendance')
            .update({
              clock_in: now,
              status: 'present'
            })
            .eq('id', existingAttendance.id);
        } else {
          // Create new record
          await supabase
            .from('attendance')
            .insert({
              user_id: user.id,
              date: today,
              clock_in: now,
              status: 'present'
            });
        }
        toast.success('Clocked in successfully!');
        setIsClockedIn(true);
      } else {
        // Clock out
        if (existingAttendance) {
          await supabase
            .from('attendance')
            .update({
              clock_out: now
            })
            .eq('id', existingAttendance.id);
          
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
  
  return (
    <Button 
      onClick={handleClockInOut} 
      disabled={isLoading}
      variant={isClockedIn ? "destructive" : "default"}
      className="w-full"
    >
      <Clock className="h-4 w-4 mr-2" />
      {isClockedIn ? 'Clock Out' : 'Clock In'}
    </Button>
  );
};

export default ClockInOutButton;
