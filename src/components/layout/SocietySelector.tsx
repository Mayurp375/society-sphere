
import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Building2 } from 'lucide-react';
import { UserRole } from '@/lib/types';

interface Society {
  id: string;
  name: string;
}

const SocietySelector: React.FC = () => {
  const { user } = useAuth();
  const [societies, setSocieties] = useState<Society[]>([]);
  const [selectedSociety, setSelectedSociety] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSocieties = async () => {
      if (!user) return;

      try {
        let query = supabase.from('societies').select('id, name');

        // Filter societies based on user role
        if (user.role === UserRole.MANAGER) {
          // Managers can only see societies they manage
          query = query.eq('manager_id', user.id);
        } else if (user.role === UserRole.ADMIN) {
          // Admins can see societies in their branch
          query = query.eq('branch_id', user.branchId);
        }
        // Super admins can see all societies (no filter needed)

        const { data, error } = await query.order('name');

        if (error) {
          console.error('Error fetching societies:', error);
          return;
        }

        setSocieties(data || []);

        // Set default selection to first society if available
        if (data && data.length > 0) {
          setSelectedSociety(data[0].id);
        }
      } catch (error) {
        console.error('Error fetching societies:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSocieties();
  }, [user]);

  // Don't show the selector for roles that don't need it
  if (!user || [UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER].includes(user.role)) {
    return null;
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Building2 className="h-4 w-4" />
        <span>Loading...</span>
      </div>
    );
  }

  if (societies.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Building2 className="h-4 w-4" />
        <span>No societies available</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Building2 className="h-4 w-4 text-muted-foreground" />
      <Select value={selectedSociety} onValueChange={setSelectedSociety}>
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Select Society" />
        </SelectTrigger>
        <SelectContent>
          {societies.map((society) => (
            <SelectItem key={society.id} value={society.id}>
              {society.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default SocietySelector;
