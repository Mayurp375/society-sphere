
import { useState } from 'react';
import { FileClock } from 'lucide-react';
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
import { format } from 'date-fns';
import { Timesheet } from '@/lib/database.types';

interface TimesheetFormProps {
  onSuccess: () => void;
}

const TimesheetForm = ({ onSuccess }: TimesheetFormProps) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [hoursWorked, setHoursWorked] = useState('8');
  const [tasksCompleted, setTasksCompleted] = useState('');
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.id) return;
    
    try {
      setIsLoading(true);
      const today = format(new Date(), 'yyyy-MM-dd');
      
      // Check if a timesheet already exists for today
      const { data: existingTimesheet, error: fetchError } = await supabase
        .from('timesheets')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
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
            date: today,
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
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit Daily Timesheet</CardTitle>
        <CardDescription>
          Record your hours and tasks completed today
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="hours">Hours Worked</Label>
            <Input
              id="hours"
              type="number"
              min="0"
              max="24"
              step="0.5"
              value={hoursWorked}
              onChange={(e) => setHoursWorked(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="tasks">Tasks Completed</Label>
            <Textarea
              id="tasks"
              rows={5}
              placeholder="Describe the tasks you completed today..."
              value={tasksCompleted}
              onChange={(e) => setTasksCompleted(e.target.value)}
              required
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isLoading}>
            <FileClock className="h-4 w-4 mr-2" />
            {isLoading ? 'Submitting...' : 'Submit Timesheet'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default TimesheetForm;
