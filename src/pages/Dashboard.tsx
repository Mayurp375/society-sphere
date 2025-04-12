
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Home } from 'lucide-react';
import ExpiringAMCWidget from '@/components/dashboard/ExpiringAMCWidget';
import PageLayout from '@/components/layout/PageLayout';
import { supabase, filterByUserAssociation } from '@/integrations/supabase/client';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    societies: 0,
    members: 0,
    events: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  
  // Admin, Manager and SCT roles can see the AMC widget
  const canSeeAMCWidget = user && [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT].includes(user.role);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      if (!user) return;
      
      setIsLoading(true);
      try {
        // Fetch societies count
        let query = supabase.from('societies').select('id', { count: 'exact', head: true });
        if (user.role !== UserRole.SUPER_ADMIN) {
          // Filter by branch for ADMIN and MANAGER
          if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
            query = query.eq('branch_id', user.branchId);
          }
          // For society-level users, only show their society
          if ([UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER].includes(user.role) && user.societyId) {
            query = query.eq('id', user.societyId);
          }
        } else if (user.branchId) {
          // Super admin with branch filter
          query = query.eq('branch_id', user.branchId);
        }
        
        const { count: societiesCount, error: societiesError } = await query;
        
        if (societiesError) {
          console.error('Error fetching societies count:', societiesError);
        }
        
        // Fetch members count
        let membersQuery = supabase.from('society_members').select('id', { count: 'exact', head: true });
        if (user.societyId) {
          // If user is associated with a society, only show that society's members
          membersQuery = membersQuery.eq('society_id', user.societyId);
        } else if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
          // For Admin/Manager, we need to get society IDs for their branch first
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            membersQuery = membersQuery.in('society_id', societyIds);
          }
        } else if (user.role === UserRole.SUPER_ADMIN && user.branchId) {
          // Super admin with branch filter - get societies in that branch
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            membersQuery = membersQuery.in('society_id', societyIds);
          }
        }
        
        const { count: membersCount, error: membersError } = await membersQuery;
        
        if (membersError) {
          console.error('Error fetching members count:', membersError);
        }
        
        // Fetch events count
        let eventsQuery = supabase.from('events').select('id', { count: 'exact', head: true });
        if (user.societyId) {
          // If user is associated with a society, only show that society's events
          eventsQuery = eventsQuery.eq('society_id', user.societyId);
        } else if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
          // For Admin/Manager, we need to get society IDs for their branch first
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            eventsQuery = eventsQuery.in('society_id', societyIds);
          }
        } else if (user.role === UserRole.SUPER_ADMIN && user.branchId) {
          // Super admin with branch filter - get societies in that branch
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            eventsQuery = eventsQuery.in('society_id', societyIds);
          }
        }
        
        const { count: eventsCount, error: eventsError } = await eventsQuery;
        
        if (eventsError) {
          console.error('Error fetching events count:', eventsError);
        }
        
        setStats({
          societies: societiesCount || 0,
          members: membersCount || 0,
          events: eventsCount || 0
        });
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDashboardStats();
  }, [user]);

  return (
    <PageLayout title="Dashboard" icon={<Home className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Welcome to SocietySphere, your comprehensive society management solution.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Societies</h3>
            <div className="text-3xl font-bold text-primary">
              {isLoading ? (
                <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              ) : (
                stats.societies
              )}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Members</h3>
            <div className="text-3xl font-bold text-primary">
              {isLoading ? (
                <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              ) : (
                stats.members
              )}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Events</h3>
            <div className="text-3xl font-bold text-primary">
              {isLoading ? (
                <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              ) : (
                stats.events
              )}
            </div>
          </div>
        </div>
        
        {canSeeAMCWidget && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <ExpiringAMCWidget />
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default Dashboard;
