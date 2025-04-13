
import { useState } from 'react';
import { FileText } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageLayout from '@/components/layout/PageLayout';
import ClockInOutButton from '@/components/timesheet/ClockInOutButton';
import TimesheetForm from '@/components/timesheet/TimesheetForm';
import AttendanceHistory from '@/components/timesheet/AttendanceHistory';
import TimesheetHistory from '@/components/timesheet/TimesheetHistory';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import TimesheetAdminPanel from '@/components/timesheet/TimesheetAdminPanel';

const TimesheetPage = () => {
  const { user } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  
  const refreshData = () => {
    setRefreshKey(prev => prev + 1);
  };
  
  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  
  return (
    <PageLayout title="Timesheet" icon={<FileText className="h-6 w-6" />}>
      <div className="mb-6">
        <p className="text-muted-foreground">
          Record your daily attendance and submit timesheets for approval.
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <Tabs defaultValue="current" className="w-full">
            <TabsList>
              <TabsTrigger value="current">Today's Entry</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
              {isAdmin && <TabsTrigger value="admin">Admin</TabsTrigger>}
            </TabsList>
            
            <TabsContent value="current" className="space-y-6 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Attendance</CardTitle>
                </CardHeader>
                <CardContent>
                  <ClockInOutButton onSuccess={refreshData} />
                </CardContent>
              </Card>
              
              <TimesheetForm onSuccess={refreshData} />
            </TabsContent>
            
            <TabsContent value="history" className="space-y-6 mt-6">
              <AttendanceHistory key={`attendance-${refreshKey}`} refreshTrigger={refreshKey} />
              <TimesheetHistory key={`timesheet-${refreshKey}`} refreshTrigger={refreshKey} />
            </TabsContent>
            
            {isAdmin && (
              <TabsContent value="admin" className="space-y-6 mt-6">
                <TimesheetAdminPanel />
              </TabsContent>
            )}
          </Tabs>
        </div>
        
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Instructions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium">Clock In/Out</h4>
                <p className="text-sm text-muted-foreground">
                  Use the "Clock In" button when you start your workday and "Clock Out" 
                  when you finish. This helps in tracking your attendance.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium">Daily Timesheet</h4>
                <p className="text-sm text-muted-foreground">
                  Record your productive hours and tasks completed during the day.
                  Ensure you submit your timesheet before the end of the day.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium">Approval Process</h4>
                <p className="text-sm text-muted-foreground">
                  All submitted timesheets will be reviewed by an administrator.
                  You can check the status in the history tab.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageLayout>
  );
};

export default TimesheetPage;
