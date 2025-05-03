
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
