
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Wrench, Calendar, Building2, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import PageLayout from '@/components/layout/PageLayout';
import AMCDialog from '@/components/maintenance/AMCDialog';
import AMCTable from '@/components/maintenance/AMCTable';
import MaintenanceRequestTable from '@/components/maintenance/MaintenanceRequestTable';
import MaintenanceBillsTable from '@/components/maintenance/MaintenanceBillsTable';
import MaintenanceBillDialog from '@/components/maintenance/MaintenanceBillDialog';
import FlatMaintenanceBillDialog from '@/components/maintenance/FlatMaintenanceBillDialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  getAnnualMaintenanceContracts, 
  getMaintenanceRequests,
  getMaintenanceRequestsByFlat
} from '@/lib/database-operations';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/lib/types';
import type { Society, SocietyMember } from '@/lib/database.types';

const MaintenancePage = () => {
  const { user } = useAuth();
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>('');
  const [selectedFlatNumber, setSelectedFlatNumber] = useState<string>('');
  const [societies, setSocieties] = useState<Society[]>([]);
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [isAMCDialogOpen, setIsAMCDialogOpen] = useState(false);
  const [isBillDialogOpen, setIsBillDialogOpen] = useState(false);
  const [isFlatBillDialogOpen, setIsFlatBillDialogOpen] = useState(false);
  const [refreshBills, setRefreshBills] = useState(0);
  
  useEffect(() => {
    const fetchSocieties = async () => {
      try {
        let query = supabase.from('societies').select('*');
        
        if (user) {
          if (
            user.role === UserRole.MEMBER ||
            user.role === UserRole.COMMITTEE ||
            user.role === UserRole.SCT ||
            user.role === UserRole.TENANT 
          ) {
            if (user.societyId) {
              query = query.eq('id', user.societyId);
            } else {
              console.warn('User has member-type role but no societyId');
              setSocieties([]);
              return;
            }
          } else if (user.role === UserRole.MANAGER) {
            query = query.eq('manager_id', user.id);
          } else if (user.role === UserRole.ADMIN && user.branchId) {
            query = query.eq('branch_id', user.branchId);
          }
        }
        
        const { data, error } = await query.order('name');
        
        if (error) {
          throw error;
        }
        
        if (data && data.length > 0) {
          setSocieties(data);
          if (user?.societyId && data.some(s => s.id === user.societyId)) {
            setSelectedSocietyId(user.societyId);
          } else if (!selectedSocietyId || !data.some(s => s.id === selectedSocietyId)) {
            setSelectedSocietyId(data[0].id);
          }
        } else {
          setSocieties([]);
          setSelectedSocietyId('');
        }
      } catch (error) {
        console.error('Error fetching societies:', error);
      }
    };
    
    fetchSocieties();
  }, [user, selectedSocietyId]);
  
  useEffect(() => {
    if (!selectedSocietyId) return;
    
    const fetchMembers = async () => {
      try {
        const { data, error } = await supabase
          .from('society_members')
          .select('*')
          .eq('society_id', selectedSocietyId)
          .order('flat_number');
          
        if (error) {
          throw error;
        }
        
        if (data) {
          // Convert data to match SocietyMember type with proper number types
          const convertedData = data.map((member: any) => ({
            ...member,
            maintenance_charge: typeof member.maintenance_charge === 'boolean' ? 0 : Number(member.maintenance_charge),
            parking_charges: typeof member.parking_charges === 'boolean' ? 0 : Number(member.parking_charges),
            outstanding: typeof member.outstanding === 'boolean' ? 0 : Number(member.outstanding),
          }));
          setMembers(convertedData as SocietyMember[]);
          
          if (convertedData.length > 0 && !selectedFlatNumber) {
            setSelectedFlatNumber(convertedData[0].flat_number);
          }
        }
      } catch (error) {
        console.error('Error fetching society members:', error);
      }
    };
    
    fetchMembers();
  }, [selectedSocietyId]);
  
  const { 
    data: amcData, 
    isLoading: amcLoading, 
    refetch: refetchAMC 
  } = useQuery({
    queryKey: ['maintenance', 'amc', selectedSocietyId],
    queryFn: () => getAnnualMaintenanceContracts(selectedSocietyId),
    enabled: !!selectedSocietyId,
  });
  
  const { 
    data: maintenanceRequests, 
    isLoading: requestsLoading, 
    refetch: refetchRequests 
  } = useQuery({
    queryKey: ['maintenance', 'requests', selectedSocietyId],
    queryFn: () => getMaintenanceRequests(selectedSocietyId),
    enabled: !!selectedSocietyId,
  });
  
  const { 
    data: flatMaintenanceRequests, 
    isLoading: flatRequestsLoading, 
    refetch: refetchFlatRequests 
  } = useQuery({
    queryKey: ['maintenance', 'requests', selectedSocietyId, selectedFlatNumber],
    queryFn: () => getMaintenanceRequestsByFlat(selectedSocietyId, selectedFlatNumber),
    enabled: !!selectedSocietyId && !!selectedFlatNumber,
  });
  
  const handleSocietyChange = (societyId: string) => {
    setSelectedSocietyId(societyId);
    setSelectedFlatNumber('');
  };
  
  const handleFlatChange = (flatNumber: string) => {
    setSelectedFlatNumber(flatNumber);
  };
  
  const handleAMCSuccess = () => {
    refetchAMC();
  };
  
  const handleRequestSuccess = () => {
    refetchRequests();
    refetchFlatRequests();
  };

  const handleMaintenanceBillSuccess = () => {
    setRefreshBills((prev) => prev + 1);
  };

  const handleDeleteBill = async (billId: string) => {
    if (!billId) return;
    const confirmed = window.confirm('Are you sure you want to delete this bill?');
    if (!confirmed) return;
    try {
      await supabase.from('maintenance_bills').delete().eq('id', billId);
    } catch (error) {
      alert('Failed to delete bill.');
      console.error(error);
    }
  };
  
  const isSocietySelectionDisabled = user?.role === UserRole.MEMBER || 
                                    user?.role === UserRole.COMMITTEE || 
                                    user?.role === UserRole.SCT ||
                                    user?.role === UserRole.TENANT || // <-- Disable for TENANT as well
                                    societies.length === 0;
  
  return (
    <PageLayout title="Maintenance" icon={<Wrench className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <p className="text-muted-foreground">
              Manage maintenance requests and annual maintenance contracts for your society
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <Select 
              value={selectedSocietyId} 
              onValueChange={handleSocietyChange} 
              disabled={isSocietySelectionDisabled}
            >
              <SelectTrigger className="w-full sm:w-[200px]">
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
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Pending Requests</h3>
            <div className="text-3xl font-bold text-primary">
              {maintenanceRequests?.filter(r => r.status === 'pending').length || 0}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">In Progress</h3>
            <div className="text-3xl font-bold text-amber-500">
              {maintenanceRequests?.filter(r => r.status === 'in_progress').length || 0}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Completed</h3>
            <div className="text-3xl font-bold text-green-500">
              {maintenanceRequests?.filter(r => r.status === 'completed').length || 0}
            </div>
          </div>
        </div>
        
        <Tabs defaultValue="society" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="society" className="flex items-center gap-1">
              <Building2 className="h-4 w-4" />
              <span>Society Maintenance</span>
            </TabsTrigger>
            <TabsTrigger value="flat" className="flex items-center gap-1">
              <Building2 className="h-4 w-4" />
              <span>Flat Maintenance</span>
            </TabsTrigger>
            <TabsTrigger value="amc" className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>AMC Tracking</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="society" className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Society Maintenance History</h2>
              
              <Button onClick={() => setIsBillDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Bill
              </Button>
            </div>

            <MaintenanceBillsTable 
              societyId={selectedSocietyId} 
              onRefresh={handleMaintenanceBillSuccess}
              onDelete={handleDeleteBill}
              key={refreshBills} // force remount/refetch on refresh
            />
          </TabsContent>
          
          <TabsContent value="flat" className="mt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <h2 className="text-xl font-semibold">Flat Maintenance Bills</h2>
              
              <div className="flex flex-wrap gap-3 items-center">
                <Select 
                  value={selectedFlatNumber} 
                  onValueChange={handleFlatChange}
                  disabled={!selectedSocietyId || members.length === 0}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select Flat" />
                  </SelectTrigger>
                  <SelectContent>
                    {members.map((member) => (
                      <SelectItem key={member.id} value={member.flat_number}>
                        {member.wing_building_no 
                          ? `${member.wing_building_no}-${member.flat_number}`
                          : member.flat_number
                        }
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Button 
                  onClick={() => setIsFlatBillDialogOpen(true)}
                  disabled={!selectedSocietyId}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Flat Bill
                </Button>
              </div>
            </div>
            
            <MaintenanceBillsTable 
              societyId={selectedSocietyId}
              flatNumber={selectedFlatNumber}
              onRefresh={handleMaintenanceBillSuccess}
              onDelete={handleDeleteBill}
              key={selectedFlatNumber + refreshBills} // force remount/refetch on refresh
            />
          </TabsContent>
          
          <TabsContent value="amc" className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Annual Maintenance Contracts</h2>
              
              <Button 
                onClick={() => setIsAMCDialogOpen(true)}
                disabled={!selectedSocietyId}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add AMC Vendor
              </Button>
            </div>
            
            <AMCTable 
              contracts={amcData || []} 
              onRefresh={refetchAMC}
            />
          </TabsContent>
        </Tabs>
      </div>
      
      <AMCDialog 
        open={isAMCDialogOpen} 
        onOpenChange={setIsAMCDialogOpen} 
        societyId={selectedSocietyId} 
        onSuccess={handleAMCSuccess}
      />
      
      <MaintenanceBillDialog
        open={isBillDialogOpen}
        onOpenChange={setIsBillDialogOpen}
        societyId={selectedSocietyId}
        members={members}
        onSuccess={handleMaintenanceBillSuccess}
      />

      <FlatMaintenanceBillDialog
        open={isFlatBillDialogOpen}
        onOpenChange={setIsFlatBillDialogOpen}
        societyId={selectedSocietyId}
        members={members}
        flatNumber={selectedFlatNumber}
        onSuccess={handleMaintenanceBillSuccess}
      />
    </PageLayout>
  );
};

export default MaintenancePage;
