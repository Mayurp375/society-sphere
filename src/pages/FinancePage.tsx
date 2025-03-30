
import { BriefcaseBusiness } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';

const FinancePage = () => {
  return (
    <PageLayout title="Finance" icon={<BriefcaseBusiness className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage financial records, transactions, and reports.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Income</h3>
            <div className="text-3xl font-bold text-primary">₹0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Expenses</h3>
            <div className="text-3xl font-bold text-destructive">₹0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Balance</h3>
            <div className="text-3xl font-bold text-green-500">₹0</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Recent Transactions</h3>
          <div className="text-center p-8 text-muted-foreground">
            No transactions found. Add a transaction to get started.
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default FinancePage;
