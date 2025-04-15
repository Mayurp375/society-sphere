
import { useState } from 'react';
import { Clock, Calendar, FileText, FileClock } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PageLayout from '@/components/layout/PageLayout';
import ClockInOutButton from '@/components/timesheet/ClockInOutButton';
import TimesheetForm from '@/components/timesheet/TimesheetForm';
import TimesheetHistory from '@/components/timesheet/TimesheetHistory';
import AttendanceHistory from '@/components/timesheet/AttendanceHistory';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';

const TimesheetPage = () => {
  const { user } = useAuth();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  
  const handleDataRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };
  
  return (
    <PageLayout title="Timesheet" icon={<Clock className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Track and manage work hours, attendance, and timesheets.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Today's Attendance</h3>
            <div className="mt-4">
              <ClockInOutButton onSuccess={handleDataRefresh} />
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">This Week</h3>
            <div className="flex items-center mt-2">
              <Calendar className="h-5 w-5 text-primary mr-2" />
              <span>View weekly summary in the History tab</span>
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Pending Approval</h3>
            <div className="flex items-center mt-2">
              <FileClock className="h-5 w-5 text-amber-500 mr-2" />
              <span>Submit your timesheet for approval</span>
            </div>
          </div>
        </div>
        
        <Tabs defaultValue="submit">
          <TabsList className="grid grid-cols-3 w-full max-w-md mb-4">
            <TabsTrigger value="submit">
              <FileText className="h-4 w-4 mr-2" />
              Submit
            </TabsTrigger>
            <TabsTrigger value="attendance">
              <Calendar className="h-4 w-4 mr-2" />
              Attendance
            </TabsTrigger>
            <TabsTrigger value="history">
              <Clock className="h-4 w-4 mr-2" />
              Timesheets
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="submit" className="mt-0">
            <TimesheetForm onSuccess={handleDataRefresh} />
          </TabsContent>
          
          <TabsContent value="attendance" className="mt-0">
            <AttendanceHistory refreshTrigger={refreshTrigger} />
          </TabsContent>
          
          <TabsContent value="history" className="mt-0">
            <TimesheetHistory refreshTrigger={refreshTrigger} />
          </TabsContent>
        </Tabs>
        
        {isAdmin && (
          <Card>
            <CardHeader>
              <CardTitle>Admin Actions</CardTitle>
              <CardDescription>
                Review and approve timesheets submitted by managers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                As an admin, you can review and approve/reject timesheets submitted by managers. 
                Use the Timesheets tab to view all submissions.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </PageLayout>
  );
};

export default TimesheetPage;
