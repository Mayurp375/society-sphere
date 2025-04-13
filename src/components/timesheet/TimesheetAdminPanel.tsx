
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface TimesheetEntry {
  id: string;
  date: string;
  user_id: string;
  hours_worked: number;
  tasks_completed: string;
  status: string;
  created_at: string;
  user_name?: string;
}

const TimesheetAdminPanel = () => {
  const { user } = useAuth();
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    if (!user) return;
    
    const fetchTimesheets = async () => {
      setIsLoading(true);
      try {
        const { data: timesheetsData, error } = await supabase
          .from('timesheets')
          .select('*')
          .eq('status', activeTab)
          .order('date', { ascending: false });
        
        if (error) throw error;
        
        // Fetch user names for each timesheet
        if (timesheetsData && timesheetsData.length > 0) {
          const userIds = [...new Set(timesheetsData.map(timesheet => timesheet.user_id))];
          
          const { data: userData, error: userError } = await supabase
            .from('auth_users')
            .select('id, name')
            .in('id', userIds);
            
          if (userError) throw userError;
          
          // Add user names to timesheet entries
          const timesheetsWithUserNames = timesheetsData.map(timesheet => {
            const userInfo = userData?.find(u => u.id === timesheet.user_id);
            return {
              ...timesheet,
              user_name: userInfo?.name || 'Unknown User'
            };
          });
          
          setTimesheets(timesheetsWithUserNames);
        } else {
          setTimesheets([]);
        }
      } catch (error) {
        console.error('Error fetching timesheets:', error);
        toast.error('Failed to load timesheets');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchTimesheets();
  }, [user, activeTab]);
  
  const handleUpdateStatus = async (id: string, status: string) => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('timesheets')
        .update({
          status,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);
      
      if (error) throw error;
      
      // Update local state
      setTimesheets(timesheets.filter(t => t.id !== id));
      
      toast.success(`Timesheet ${status === 'approved' ? 'approved' : 'rejected'} successfully`);
    } catch (error) {
      console.error('Error updating timesheet status:', error);
      toast.error('Failed to update timesheet status');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Timesheet Approvals</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="pending" onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
          </TabsList>
          
          <TabsContent value={activeTab} className="space-y-4">
            {isLoading ? (
              // Skeleton loading state
              <>
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </>
            ) : timesheets.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No {activeTab} timesheets found
              </p>
            ) : (
              timesheets.map((timesheet) => (
                <div 
                  key={timesheet.id} 
                  className="border rounded-lg p-4 space-y-2"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium">{timesheet.user_name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(timesheet.date), 'dd MMM yyyy')} - {timesheet.hours_worked} hours
                      </p>
                    </div>
                    
                    {activeTab === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-green-500 hover:text-green-700 hover:bg-green-50"
                          onClick={() => handleUpdateStatus(timesheet.id, 'approved')}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleUpdateStatus(timesheet.id, 'rejected')}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    )}
                    
                    <div className={cn(
                      "text-xs px-2 py-1 rounded-full",
                      activeTab === 'approved' ? "bg-green-100 text-green-800" :
                      activeTab === 'rejected' ? "bg-red-100 text-red-800" :
                      "bg-yellow-100 text-yellow-800"
                    )}>
                      {activeTab}
                    </div>
                  </div>
                  
                  <div className="text-sm">
                    <p className="font-medium">Tasks completed:</p>
                    <p className="text-muted-foreground">{timesheet.tasks_completed}</p>
                  </div>
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default TimesheetAdminPanel;
