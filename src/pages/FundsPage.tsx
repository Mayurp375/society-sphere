
import { Wallet } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';

const FundsPage = () => {
  return (
    <PageLayout title="Society Funds" icon={<Wallet className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage society funds and track financial activities.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Fund</h3>
            <div className="text-3xl font-bold text-primary">₹0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Fund Utilization</h3>
            <div className="text-3xl font-bold text-amber-500">₹0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Balance</h3>
            <div className="text-3xl font-bold text-green-500">₹0</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Recent Fund Activities</h3>
          <div className="text-center p-8 text-muted-foreground">
            No fund activities found.
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default FundsPage;
