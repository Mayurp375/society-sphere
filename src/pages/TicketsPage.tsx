
import { TicketCheck } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';

const TicketsPage = () => {
  return (
    <PageLayout title="Tickets" icon={<TicketCheck className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage and track support tickets for your society.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Open Tickets</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">In Progress</h3>
            <div className="text-3xl font-bold text-amber-500">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Resolved</h3>
            <div className="text-3xl font-bold text-green-500">0</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Recent Tickets</h3>
          <div className="text-center p-8 text-muted-foreground">
            No tickets found. Create a new ticket to get started.
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default TicketsPage;
