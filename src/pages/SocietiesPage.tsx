
import { Building2 } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';

const SocietiesPage = () => {
  return (
    <PageLayout title="Societies" icon={<Building2 className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage societies under your administration.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Societies</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Active Societies</h3>
            <div className="text-3xl font-bold text-green-500">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Inactive Societies</h3>
            <div className="text-3xl font-bold text-destructive">0</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Society Directory</h3>
          <div className="text-center p-8 text-muted-foreground">
            No societies found. Add a society to get started.
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default SocietiesPage;
