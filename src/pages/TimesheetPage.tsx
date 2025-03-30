
import { Clock } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';

const TimesheetPage = () => {
  return (
    <PageLayout title="Timesheet" icon={<Clock className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Track and manage work hours and schedules.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Hours This Week</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Hours This Month</h3>
            <div className="text-3xl font-bold text-amber-500">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Pending Approval</h3>
            <div className="text-3xl font-bold text-destructive">0</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Recent Timesheet Entries</h3>
          <div className="text-center p-8 text-muted-foreground">
            No timesheet entries found. Add an entry to get started.
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default TimesheetPage;
