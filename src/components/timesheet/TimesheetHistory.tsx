
import { useState, useEffect } from 'react';
import { Calendar, FileCheck, FileX, CheckCircle } from 'lucide-react';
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
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";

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
        
        const { data, error } = await supabase
          .from('timesheets')
          .select('*')
          .order('date', { ascending: false });
        
        if (error) throw error;
        
        setTimesheets(data as Timesheet[]);
      } catch (error) {
        console.error('Error fetching timesheets:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchTimesheets();
  }, [user?.id, refreshTrigger]);
  
  const handleApprove = async (id: string) => {
    if (!isAdmin) return;
    
    try {
      const { error } = await supabase
        .from('timesheets')
        .update({ status: 'approved' })
        .eq('id', id);
      
      if (error) throw error;
      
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
      const { error } = await supabase
        .from('timesheets')
        .update({ status: 'rejected' })
        .eq('id', id);
      
      if (error) throw error;
      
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
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Hours</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {timesheets.map((timesheet) => (
              <TableRow key={timesheet.id}>
                <TableCell className="font-medium">
                  {format(parseISO(timesheet.date), 'MMMM d, yyyy')}
                </TableCell>
                <TableCell>{timesheet.hours_worked}</TableCell>
                <TableCell>{getStatusBadge(timesheet.status)}</TableCell>
                <TableCell>
                  {timesheet.created_at
                    ? format(parseISO(timesheet.created_at), 'MMM d, h:mm a')
                    : 'Unknown'}
                </TableCell>
                <TableCell>
                  {isAdmin && timesheet.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-green-600" 
                        onClick={() => handleApprove(timesheet.id)}
                      >
                        <FileCheck className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-destructive" 
                        onClick={() => handleReject(timesheet.id)}
                      >
                        <FileX className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  )}
                  {!isAdmin && (
                    <Button variant="outline" size="sm" className="text-primary">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default TimesheetHistory;
