import { Settings } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '@/components/layout/PageLayout';
import LedgerReportSection from '@/components/finance/LedgerReportSection';
import { useAuth } from '@/contexts/AuthContext';
import { getEventsTable, getSocietiesTable } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin } from 'lucide-react';

const AdministrationPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  // Fetch upcoming events
  useEffect(() => {
    const fetchUpcomingEvents = async () => {
      try {
        let query = getEventsTable()
          .select('*')
          .gte('start_date', new Date().toISOString())
          .order('start_date', { ascending: true })
          .limit(3);
        
        // Apply filtering based on user role and permissions
        if (user?.societyId) {
          query = query.eq('society_id', user.societyId);
        } else if (user?.role === 'MANAGER') {
          // For managers, we need to get their societies first
          const { data: societies } = await getSocietiesTable()
            .select('id, name')
            .eq('manager_id', user.id)
            .eq('status', 'active');
          
          if (societies && societies.length > 0) {
            query = query.in('society_id', societies.map(s => s.id));
          }
        }
        
        const { data, error } = await query;
        
        if (error) throw error;
        setUpcomingEvents(data || []);
      } catch (error) {
        console.error('Error fetching upcoming events:', error);
      }
    };
    
    fetchUpcomingEvents();
  }, [user]);

  // Format date to be more readable
  const formatEventDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <PageLayout title="Administration" icon={<Settings className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage administrative tasks and settings for your society.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Upcoming Events Card */}
          <div className="bg-card rounded-lg border p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Upcoming Events</h2>
              <Button variant="ghost" onClick={() => navigate('/events')}>
                <Calendar className="h-4 w-4 mr-2" />
                View All
              </Button>
            </div>
            
            {upcomingEvents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No upcoming events scheduled
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingEvents.map((event) => (
                  <div key={event.id} className="p-3 bg-muted/50 rounded-md">
                    <h3 className="font-medium">{event.title}</h3>
                    <div className="text-sm text-muted-foreground mt-2 space-y-1">
                      <div className="flex items-center">
                        <Clock className="h-3.5 w-3.5 mr-2" />
                        {formatEventDate(event.start_date)}
                      </div>
                      <div className="flex items-center">
                        <MapPin className="h-3.5 w-3.5 mr-2" />
                        {event.location}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* Placeholder for another administrative card */}
          <div className="bg-card rounded-lg border p-6">
            <h2 className="text-xl font-semibold mb-4">Quick Links</h2>
            <div className="flex flex-col space-y-2">
              <Button variant="outline" className="justify-start" onClick={() => navigate('/tickets')}>
                View Support Tickets
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => navigate('/maintenance')}>
                Maintenance Requests
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => navigate('/members')}>
                Manage Members
              </Button>
            </div>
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
