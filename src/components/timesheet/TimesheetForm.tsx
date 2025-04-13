import { useState, useEffect } from 'react';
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
import { Badge } from '@/components/ui/badge';

interface TimesheetFormProps {
  onSuccess: () => void;
}

const TimesheetForm = ({ onSuccess }: TimesheetFormProps) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hoursWorked, setHoursWorked] = useState('8');
  const [tasksCompleted, setTasksCompleted] = useState('');
  const [existingTimesheet, setExistingTimesheet] = useState<Timesheet | null>(null);
  
  useEffect(() => {
    if (!user?.id) return;
    
    const checkExistingTimesheet = async () => {
      setIsLoading(true);
      try {
        const today = format(new Date(), 'yyyy-MM-dd');
        
        const { data, error } = await supabase
          .from('timesheets')
          .select('*')
          .eq('user_id', user.id)
          .eq('date', today)
          .single();
        
        if (error) {
          if (error.code !== 'PGRST116') { // Not found error
            throw error;
          }
          // No existing timesheet found
          setExistingTimesheet(null);
        } else {
          // Existing timesheet found - need to type assert to ensure correct status type
          const typedTimesheet = {
            ...data,
            status: data.status as "pending" | "approved" | "rejected"
          };
          setExistingTimesheet(typedTimesheet);
          setHoursWorked(typedTimesheet.hours_worked.toString());
          setTasksCompleted(typedTimesheet.tasks_completed);
        }
      } catch (error) {
        console.error('Error checking existing timesheet:', error);
        toast.error('Failed to load timesheet data');
      } finally {
        setIsLoading(false);
      }
    };
    
    checkExistingTimesheet();
  }, [user?.id]);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.id) return;
    
    try {
      setIsSubmitting(true);
      const today = format(new Date(), 'yyyy-MM-dd');
      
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
        
        // Update local state with properly typed status
        setExistingTimesheet({
          ...existingTimesheet,
          hours_worked: Number(hoursWorked),
          tasks_completed: tasksCompleted,
          status: "pending",
          updated_at: new Date().toISOString()
        });
      } else {
        // Create new timesheet
        const { data, error } = await supabase
          .from('timesheets')
          .insert({
            user_id: user.id,
            date: today,
            hours_worked: Number(hoursWorked),
            tasks_completed: tasksCompleted,
            status: 'pending'
          })
          .select()
          .single();
        
        if (error) throw error;
        
        toast.success('Timesheet submitted successfully!');
        
        // Update local state with properly typed status
        if (data) {
          setExistingTimesheet({
            ...data,
            status: "pending" // Ensure correct type
          });
        }
      }
      
      onSuccess();
    } catch (error) {
      console.error('Error submitting timesheet:', error);
      toast.error('Failed to submit timesheet');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Get status badge color
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 hover:bg-green-100';
      case 'rejected':
        return 'bg-red-100 text-red-800 hover:bg-red-100';
      case 'pending':
      default:
        return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100';
    }
  };
  
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle>Submit Daily Timesheet</CardTitle>
            <CardDescription>
              Record your hours and tasks completed today
            </CardDescription>
          </div>
          
          {existingTimesheet && (
            <Badge className={getStatusBadgeColor(existingTimesheet.status)}>
              {existingTimesheet.status}
            </Badge>
          )}
        </div>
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
              disabled={isLoading || existingTimesheet?.status === 'approved'}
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
              disabled={isLoading || existingTimesheet?.status === 'approved'}
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            type="submit" 
            className="w-full" 
            disabled={
              isLoading || 
              isSubmitting || 
              existingTimesheet?.status === 'approved'
            }
          >
            <FileClock className="h-4 w-4 mr-2" />
            {isSubmitting ? 'Submitting...' : (
              existingTimesheet ? 'Update Timesheet' : 'Submit Timesheet'
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default TimesheetForm;
