
import { Calendar } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';

const EventsPage = () => {
  return (
    <PageLayout title="Events" icon={<Calendar className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage and track society events and gatherings.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Upcoming Events</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">This Month</h3>
            <div className="text-3xl font-bold text-amber-500">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Past Events</h3>
            <div className="text-3xl font-bold text-green-500">0</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Upcoming Events</h3>
          <div className="text-center p-8 text-muted-foreground">
            No events scheduled. Create a new event to get started.
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default EventsPage;
