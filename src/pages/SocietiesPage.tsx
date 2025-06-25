import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Building2, Users, Settings, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import SocietyChargesTable from '@/components/societies/SocietyChargesTable';
import ChargesDialog from '@/components/societies/ChargesDialog';
import AddChargeCategoryDialog from '@/components/societies/AddChargeCategoryDialog';
import BankAccountList from '@/components/societies/BankAccountList';
import PageLayout from '@/components/layout/PageLayout';

// Define interfaces for data types
interface Society {
  id: string;
  name: string;
  address: string;
  status: string;
  branch_id?: number;
  manager_id?: string;
  created_at?: string;
}

interface SocietyCharges {
  id: string;
  society_id: string;
  maintenance_charge?: number;
  parking_charge?: number;
  stilt_charge?: number;
  sinking_charge?: number;
  repairing_charge?: number;
  fine_charge?: number;
  outstanding_charge?: number;
  interest_rate?: number;
  sqft_rate?: number;
  custom_charges?: Record<string, number>;
  charge_patterns?: ChargePatterns;
  created_at?: string;
  updated_at?: string;
}

interface ChargePatterns {
  [key: string]: any;
}

const SocietiesPage = () => {
  const { user } = useAuth();
  const [societies, setSocieties] = useState<Society[]>([]);
  const [selectedSociety, setSelectedSociety] = useState<Society | null>(null);
  const [isChargesDialogOpen, setIsChargesDialogOpen] = useState(false);
  const [isAddCategoryDialogOpen, setIsAddCategoryDialogOpen] = useState(false);
  const [chargePatterns, setChargePatterns] = useState<ChargePatterns>({});

  const isManager = user?.role === UserRole.MANAGER;
  const isAdmin = user?.role === UserRole.ADMIN;
  const canManage = isManager || isAdmin;

  useEffect(() => {
    if (user?.branchId) {
      fetchSocieties();
    }
  }, [user]);

  const fetchSocieties = async () => {
    if (!user?.branchId) return;

    try {
      const { data, error } = await supabase
        .from('societies')
        .select('*')
        .eq('branch_id', user.branchId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSocieties(data || []);
    } catch (error) {
      console.error('Error fetching societies:', error);
      toast.error('Failed to fetch societies');
    }
  };

  const fetchSocietyCharges = async (societyId: string) => {
    try {
      const { data, error } = await supabase
        .from('society_charges')
        .select('*')
        .eq('society_id', societyId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        // Safely handle charge_patterns
        const patterns = data.charge_patterns;
        if (patterns && typeof patterns === 'object') {
          setChargePatterns(patterns as ChargePatterns);
        } else {
          setChargePatterns({});
        }
      }
    } catch (error) {
      console.error('Error fetching society charges:', error);
      toast.error('Failed to fetch society charges');
    }
  };

  const handleSocietySelect = (society: Society) => {
    setSelectedSociety(society);
    fetchSocietyCharges(society.id);
  };

  return (
    <PageLayout title="Societies" icon={<Building2 className="h-6 w-6" />}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 mr-2" />
              Societies
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {societies.length === 0 ? (
                <div className="text-center text-muted-foreground">
                  No societies found.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {societies.map((society) => (
                    <Card key={society.id} className="hover:shadow-md transition-shadow duration-200">
                      <CardHeader className="space-y-1">
                        <CardTitle className="text-sm font-medium">{society.name}</CardTitle>
                      </CardHeader>
                      <CardContent className="pl-2 pb-2">
                        <div className="text-sm text-muted-foreground">
                          Address: {society.address}
                        </div>
                        <div className="flex items-center gap-1 mt-2">
                          <Badge variant="secondary">{society.status}</Badge>
                          <span className="text-xs text-muted-foreground">
                            Created: {format(new Date(society.created_at || ''), 'dd MMM yyyy')}
                          </span>
                        </div>
                        <Button
                          variant="link"
                          size="sm"
                          className="mt-4"
                          onClick={() => handleSocietySelect(society)}
                        >
                          View Details
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {selectedSociety && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-4 w-4 mr-2" />
                Society Charges for {selectedSociety.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <SocietyChargesTable societyId={selectedSociety.id} />
                <Button onClick={() => setIsChargesDialogOpen(true)}>
                  <DollarSign className="h-4 w-4 mr-2" />
                  Edit Charges
                </Button>
                <Button variant="outline" onClick={() => setIsAddCategoryDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Charge Category
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
        
        {selectedSociety && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 mr-2" />
                Bank Accounts for {selectedSociety.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <BankAccountList societyId={selectedSociety.id} />
            </CardContent>
          </Card>
        )}

        {/* Dialogs */}
        <ChargesDialog
          isOpen={isChargesDialogOpen}
          onClose={() => setIsChargesDialogOpen(false)}
          societyName={selectedSociety?.name || ''}
        />

        <AddChargeCategoryDialog
          isOpen={isAddCategoryDialogOpen}
          onClose={() => setIsAddCategoryDialogOpen(false)}
          onSuccess={() => {
            setIsAddCategoryDialogOpen(false);
            if (selectedSociety) {
              fetchSocietyCharges(selectedSociety.id);
            }
          }}
        />
      </div>
    </PageLayout>
  );
};

export default SocietiesPage;
