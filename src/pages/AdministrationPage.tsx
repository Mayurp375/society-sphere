
import { Settings } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '@/components/layout/PageLayout';
import LedgerReportSection from '@/components/finance/LedgerReportSection';
import { useAuth } from '@/contexts/AuthContext';
import { useSociety } from '@/contexts/SocietyContext';
import { getEventsTable, getSocietiesTable, supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/lib/types';

const AdministrationPage = () => {
  const { user } = useAuth();
  const { selectedSocietyId } = useSociety();
  const navigate = useNavigate();
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  // Fetch upcoming events based on selected society
  useEffect(() => {
    const fetchUpcomingEvents = async () => {
      if (!selectedSocietyId) {
        setUpcomingEvents([]);
        return;
      }

      try {
        let query = getEventsTable()
          .select('*')
          .eq('society_id', selectedSocietyId)
          .gte('start_date', new Date().toISOString())
          .order('start_date', { ascending: true })
          .limit(3);
        
        const { data, error } = await query;
        
        if (error) throw error;
        setUpcomingEvents(data || []);
      } catch (error) {
        console.error('Error fetching upcoming events:', error);
      }
    };
    
    fetchUpcomingEvents();
  }, [selectedSocietyId]);

  // Add this function for role-based society selection
  const fetchSocietiesByRole = async (user) => {
    let query = supabase.from('societies').select('*');

    if (user) {
      if (
        user.role === UserRole.MEMBER ||
        user.role === UserRole.COMMITTEE ||
        user.role === UserRole.SCT ||
        user.role === UserRole.TENANT // <-- Allow TENANT same as MEMBER
      ) {
        if (user.societyId) {
          query = query.eq('id', user.societyId);
        } else {
          console.warn('User has member-type role but no societyId');
          return [];
        }
      } else if (user.role === UserRole.MANAGER) {
        query = query.eq('manager_id', user.id);
      } else if (user.role === UserRole.ADMIN && user.branchId) {
        query = query.eq('branch_id', user.branchId);
      }
    }

    query = query.eq('status', 'active');
    const { data, error } = await query.order('name');
    if (error) {
      console.error('Error fetching societies:', error);
      return [];
    }
    return data || [];
  };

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

  // Show message when no society is selected
  if (!selectedSocietyId) {
    return (
      <PageLayout title="Administration" icon={<Settings className="h-6 w-6" />}>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-muted-foreground mb-2">No Society Selected</h3>
            <p className="text-sm text-muted-foreground">
              Please select a society from the header dropdown to view administration content.
            </p>
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Administration" icon={<Settings className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Manage administrative tasks and settings for your society.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Removed Upcoming Events Card */}
          {/* Removed Quick Links Card */}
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
