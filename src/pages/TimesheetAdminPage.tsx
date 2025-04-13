
import { FileText, ClipboardCheck } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import TimesheetAdminPanel from '@/components/timesheet/TimesheetAdminPanel';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const TimesheetAdminPage = () => {
  return (
    <PageLayout title="Timesheet Administration" icon={<ClipboardCheck className="h-6 w-6" />}>
      <div className="mb-6">
        <p className="text-muted-foreground">
          Review and manage timesheets submitted by managers.
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <TimesheetAdminPanel />
        </div>
        
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Timesheet Review Guidelines</CardTitle>
              <CardDescription>Best practices for reviewing timesheets</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium">Check Hours</h4>
                <p className="text-sm text-muted-foreground">
                  Verify that reported hours are reasonable and match the expected workload.
                  Hours should generally be between 6-10 per day.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium">Task Descriptions</h4>
                <p className="text-sm text-muted-foreground">
                  Task descriptions should be clear and adequately detailed.
                  They should reflect the actual work done during the reported hours.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium">Approval Process</h4>
                <p className="text-sm text-muted-foreground">
                  Approve timesheets that meet the guidelines.
                  For timesheets that need adjustment, reject with comments explaining the reason.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium">Review Timing</h4>
                <p className="text-sm text-muted-foreground">
                  Try to review all timesheets within 24 hours of submission.
                  This ensures payroll processing can proceed on schedule.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageLayout>
  );
};

export default TimesheetAdminPage;
