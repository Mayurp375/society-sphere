
import { Wrench } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';

const MaintenancePage = () => {
  return (
    <PageLayout title="Maintenance" icon={<Wrench className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage maintenance requests and track their progress.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Pending Requests</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">In Progress</h3>
            <div className="text-3xl font-bold text-amber-500">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Completed</h3>
            <div className="text-3xl font-bold text-green-500">0</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Recent Maintenance Requests</h3>
          <div className="text-center p-8 text-muted-foreground">
            No maintenance requests found. Create a new request to get started.
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default MaintenancePage;
