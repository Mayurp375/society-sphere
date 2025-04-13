
import { useState, useEffect } from 'react';
import { Calendar, FileCheck, FileX } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { Timesheet } from '@/lib/database.types';

interface TimesheetHistoryProps {
  refreshTrigger: number;
}

const TimesheetHistory = ({ refreshTrigger }: TimesheetHistoryProps) => {
  const { user } = useAuth();
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  
  useEffect(() => {
    const fetchTimesheets = async () => {
      if (!user?.id) return;
      
      try {
        setIsLoading(true);
        
        let query = supabase
          .from('timesheets')
          .select(`
            *,
            user:user_id(id, name)
          `)
          .order('date', { ascending: false });
        
        // If not admin, only show user's own timesheets
        if (!isAdmin) {
          query = query.eq('user_id', user.id);
        }
        
        const { data, error } = await query;
        
        if (error) throw error;
        
        setTimesheets(data || []);
      } catch (error) {
        console.error('Error fetching timesheets:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchTimesheets();
  }, [user?.id, isAdmin, refreshTrigger]);
  
  const handleApprove = async (id: string) => {
    if (!isAdmin) return;
    
    try {
      await supabase
        .from('timesheets')
        .update({ status: 'approved' })
        .eq('id', id);
      
      // Update the local state
      setTimesheets(prevTimesheets =>
        prevTimesheets.map(ts =>
          ts.id === id ? { ...ts, status: 'approved' } : ts
        )
      );
    } catch (error) {
      console.error('Error approving timesheet:', error);
    }
  };
  
  const handleReject = async (id: string) => {
    if (!isAdmin) return;
    
    try {
      await supabase
        .from('timesheets')
        .update({ status: 'rejected' })
        .eq('id', id);
      
      // Update the local state
      setTimesheets(prevTimesheets =>
        prevTimesheets.map(ts =>
          ts.id === id ? { ...ts, status: 'rejected' } : ts
        )
      );
    } catch (error) {
      console.error('Error rejecting timesheet:', error);
    }
  };
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500">Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive">Rejected</Badge>;
      default:
        return <Badge className="bg-amber-500">Pending</Badge>;
    }
  };
  
  if (isLoading) {
    return <div className="text-center py-8">Loading timesheet history...</div>;
  }
  
  if (timesheets.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Timesheet History</CardTitle>
          <CardDescription>
            No timesheet entries found
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-8 text-muted-foreground">
          <Calendar className="h-12 w-12 mx-auto mb-4" />
          <p>No timesheet records found. Submit your first timesheet to get started.</p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Timesheet History</CardTitle>
        <CardDescription>
          View and manage timesheet submissions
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
                    By {(timesheet as any).user?.name || 'Unknown'}
                  </p>
                </div>
                {getStatusBadge(timesheet.status)}
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-sm text-muted-foreground">Hours:</span>
                  <p>{timesheet.hours_worked}</p>
                </div>
                
                <div>
                  <span className="text-sm text-muted-foreground">Submitted:</span>
                  <p>
                    {timesheet.created_at
                      ? format(parseISO(timesheet.created_at), 'MMM d, h:mm a')
                      : 'Unknown'}
                  </p>
                </div>
              </div>
              
              <div>
                <span className="text-sm text-muted-foreground">Tasks:</span>
                <p className="whitespace-pre-line mt-1">{timesheet.tasks_completed}</p>
              </div>
              
              {isAdmin && timesheet.status === 'pending' && (
                <div className="flex gap-2 mt-4">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-green-600" 
                    onClick={() => handleApprove(timesheet.id)}
                  >
                    <FileCheck className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-destructive" 
                    onClick={() => handleReject(timesheet.id)}
                  >
                    <FileX className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default TimesheetHistory;
