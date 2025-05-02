
import { Settings } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import LedgerReportSection from '@/components/finance/LedgerReportSection';
import { useAuth } from '@/contexts/AuthContext';

const AdministrationPage = () => {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  return (
    <PageLayout title="Administration" icon={<Settings className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage administrative tasks and settings for your society.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">Society Configuration</h3>
            <p className="text-muted-foreground">
              Configure general settings for your society.
            </p>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">User Management</h3>
            <p className="text-muted-foreground">
              Manage users and their permissions.
            </p>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">Policy Management</h3>
            <p className="text-muted-foreground">
              Configure society policies and rules.
            </p>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">Notifications</h3>
            <p className="text-muted-foreground">
              Configure notification settings.
            </p>
          </div>
        </div>

        {isAdminOrManager && (
          <div className="mt-8">
            <h2 className="text-xl font-semibold mb-4">Financial Reports</h2>
            <LedgerReportSection />
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default AdministrationPage;
