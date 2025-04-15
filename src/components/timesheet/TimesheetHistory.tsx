
import { useState, useEffect } from 'react';
import { Clock, FileCheck, FileX } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, parseISO } from 'date-fns';
import { Timesheet } from '@/lib/database.types';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

interface ExtendedTimesheet extends Timesheet {
  manager_name?: string;
}

interface TimesheetHistoryProps {
  refreshTrigger: number;
  onReapply?: () => void;
}

const TimesheetHistory = ({ refreshTrigger, onReapply }: TimesheetHistoryProps) => {
  const { user } = useAuth();
  const [timesheets, setTimesheets] = useState<ExtendedTimesheet[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingSheet, setEditingSheet] = useState<string | null>(null);
  const [taskText, setTaskText] = useState('');
  
  useEffect(() => {
    const fetchTimesheets = async () => {
      if (!user?.id) return;
      
      try {
        setIsLoading(true);
        
        const { data, error } = await supabase
          .from('timesheets')
          .select('*')
          .eq('user_id', user.id)
          .order('date', { ascending: false });
        
        if (error) throw error;
        
        // Ensure the status is correctly typed
        const typedData = data.map(sheet => ({
          ...sheet,
          status: sheet.status as 'pending' | 'approved' | 'rejected'
        }));
        
        setTimesheets(typedData as ExtendedTimesheet[]);
      } catch (error) {
        console.error('Error fetching timesheets:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchTimesheets();
  }, [user?.id, refreshTrigger]);
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500">Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive">Rejected</Badge>;
      case 'pending':
        return <Badge className="bg-amber-500">Pending</Badge>;
      default:
        return <Badge className="bg-gray-500">Unknown</Badge>;
    }
  };
  
  const handleEdit = (timesheet: ExtendedTimesheet) => {
    setEditingSheet(timesheet.id);
    setTaskText(timesheet.tasks_completed);
  };
  
  const handleCancelEdit = () => {
    setEditingSheet(null);
    setTaskText('');
  };
  
  const handleResubmit = async (timesheetId: string) => {
    if (!user?.id || !taskText.trim()) return;
    
    try {
      setIsLoading(true);
      
      const { error } = await supabase
        .from('timesheets')
        .update({
          tasks_completed: taskText,
          status: 'pending',
          updated_at: new Date().toISOString()
        })
        .eq('id', timesheetId);
      
      if (error) throw error;
      
      toast.success('Timesheet resubmitted successfully!');
      setEditingSheet(null);
      setTaskText('');
      
      // Refresh data
      if (onReapply) {
        onReapply();
      }
    } catch (error) {
      console.error('Error resubmitting timesheet:', error);
      toast.error('Failed to resubmit timesheet');
    } finally {
      setIsLoading(false);
    }
  };
  
  if (isLoading && timesheets.length === 0) {
    return <div className="text-center py-8">Loading timesheet history...</div>;
  }
  
  if (timesheets.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Timesheet History</CardTitle>
          <CardDescription>
            No timesheets found
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-8 text-muted-foreground">
          <Clock className="h-12 w-12 mx-auto mb-4" />
          <p>You haven't submitted any timesheets yet.</p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Timesheet History</CardTitle>
        <CardDescription>
          View your submitted timesheets and their status
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {timesheets.map((timesheet) => (
            <div 
              key={timesheet.id} 
              className="border rounded-lg p-4 space-y-2"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-medium">
                    {format(parseISO(timesheet.date), 'MMMM d, yyyy')}
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {timesheet.hours_worked} hours
                  </p>
                </div>
                {getStatusBadge(timesheet.status)}
              </div>
              
              {editingSheet === timesheet.id ? (
                <div className="space-y-2">
                  <Textarea
                    value={taskText}
                    onChange={(e) => setTaskText(e.target.value)}
                    rows={4}
                    placeholder="Describe tasks completed..."
                    className="w-full"
                  />
                  <div className="flex gap-2 justify-end">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleCancelEdit}
                    >
                      Cancel
                    </Button>
                    <Button 
                      size="sm" 
                      onClick={() => handleResubmit(timesheet.id)}
                      disabled={isLoading}
                    >
                      Resubmit
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <h5 className="text-sm font-medium mb-1">Tasks Completed:</h5>
                    <p className="text-sm">{timesheet.tasks_completed}</p>
                  </div>
                  
                  {timesheet.comments && (
                    <div>
                      <h5 className="text-sm font-medium mb-1">Comments:</h5>
                      <p className="text-sm">{timesheet.comments}</p>
                    </div>
                  )}
                  
                  {timesheet.status === 'rejected' && (
                    <div className="pt-2">
                      <Button 
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(timesheet)}
                      >
                        Edit & Resubmit
                      </Button>
                    </div>
                  )}
                </>
              )}
              
              <div className="flex justify-between items-center pt-2 text-xs text-muted-foreground">
                <span>Submitted: {timesheet.created_at ? format(parseISO(timesheet.created_at), 'MMM d, h:mm a') : 'Unknown'}</span>
                {timesheet.updated_at && timesheet.updated_at !== timesheet.created_at && (
                  <span>Updated: {format(parseISO(timesheet.updated_at), 'MMM d, h:mm a')}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default TimesheetHistory;
