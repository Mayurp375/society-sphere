
import { Users } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';

const MembersPage = () => {
  return (
    <PageLayout title="Society Members" icon={<Users className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage members of your society.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Members</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Active Members</h3>
            <div className="text-3xl font-bold text-green-500">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Pending Approvals</h3>
            <div className="text-3xl font-bold text-amber-500">0</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Member Directory</h3>
          <div className="text-center p-8 text-muted-foreground">
            No members found. Add members to get started.
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default MembersPage;
