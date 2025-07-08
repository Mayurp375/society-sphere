import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Wrench, Calendar, Building2, Plus, Trash2, Calculator, UserCheck, Settings, Receipt } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSociety } from '@/contexts/SocietyContext';
import PageLayout from '@/components/layout/PageLayout';
import AMCDialog from '@/components/maintenance/AMCDialog';
import AMCTable from '@/components/maintenance/AMCTable';
import MaintenanceRequestTable from '@/components/maintenance/MaintenanceRequestTable';
import MaintenanceBillsTable from '@/components/maintenance/MaintenanceBillsTable';
import MaintenanceBillDialog from '@/components/maintenance/MaintenanceBillDialog';
import FlatMaintenanceBillDialog from '@/components/maintenance/FlatMaintenanceBillDialog';
import AutoBillGenerationDialog from '@/components/maintenance/AutoBillGenerationDialog';
import GenerateBillDialog from '@/components/maintenance/GenerateBillDialog';
import VendorServiceDialog from '@/components/maintenance/VendorServiceDialog';
import VendorServiceTable from '@/components/maintenance/VendorServiceTable';
import FlatBillsSection from '@/components/maintenance/FlatBillsSection';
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
import type { SocietyMember } from '@/lib/database.types';
import { toast } from '@/components/ui/use-toast';

const MaintenancePage = () => {
  const { user } = useAuth();
  const { selectedSocietyId } = useSociety();
  const [selectedFlatNumber, setSelectedFlatNumber] = useState<string>('all');
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [isAMCDialogOpen, setIsAMCDialogOpen] = useState(false);
  const [isBillDialogOpen, setIsBillDialogOpen] = useState(false);
  const [isFlatBillDialogOpen, setIsFlatBillDialogOpen] = useState(false);
  const [isAutoBillGenerationDialogOpen, setIsAutoBillGenerationDialogOpen] = useState(false);
  const [isGenerateBillDialogOpen, setIsGenerateBillDialogOpen] = useState(false);
  const [isVendorServiceDialogOpen, setIsVendorServiceDialogOpen] = useState(false);
  const [refreshBills, setRefreshBills] = useState(0);
  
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
    queryFn: () => getMaintenanceRequestsByFlat(selectedSocietyId, selectedFlatNumber === 'all' ? '' : selectedFlatNumber),
    enabled: !!selectedSocietyId && selectedFlatNumber !== 'all',
  });
  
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
    try {
      await supabase.from('maintenance_bills').delete().eq('id', billId);
      toast.success('Bill deleted successfully');
    } catch (error) {
      toast.error('Failed to delete bill.');
      console.error(error);
    }
  };
  
  const handleVendorServiceSuccess = () => {
    // Refresh any related data if needed
  };

  const handleGenerateBillSuccess = () => {
    setRefreshBills((prev) => prev + 1);
  };
  
  // Show loading or no society selected message
  if (!selectedSocietyId) {
    return (
      <PageLayout title="Maintenance" icon={<Wrench className="h-6 w-6" />}>
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground mb-2">No Society Selected</h3>
          <p className="text-sm text-muted-foreground">
            Please select a society from the header to view maintenance information.
          </p>
        </div>
      </PageLayout>
    );
  }
  
  return (
    <PageLayout title="Maintenance" icon={<Wrench className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <p className="text-muted-foreground">
              Manage maintenance requests and generate combined maintenance bills for your society
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => setIsAutoBillGenerationDialogOpen(true)}
              disabled={!selectedSocietyId}
              variant="default"
            >
              <Calculator className="mr-2 h-4 w-4" />
              Generate Combined Bills
            </Button>
            <Button 
              onClick={() => setIsGenerateBillDialogOpen(true)}
              disabled={!selectedSocietyId}
              variant="outline"
            >
              <Settings className="mr-2 h-4 w-4" />
              Bill Generation Settings
            </Button>
          </div>
        </div>
        
        <Tabs defaultValue="bills" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="bills" className="flex items-center gap-1">
              <Building2 className="h-4 w-4" />
              <span>Maintenance Bills</span>
            </TabsTrigger>
            <TabsTrigger value="flat-bills" className="flex items-center gap-1">
              <Receipt className="h-4 w-4" />
              <span>Flat Bills</span>
            </TabsTrigger>
            <TabsTrigger value="amc" className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>AMC Tracking</span>
            </TabsTrigger>
            <TabsTrigger value="vendors" className="flex items-center gap-1">
              <UserCheck className="h-4 w-4" />
              <span>Vendors Service</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="bills" className="mt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <h2 className="text-xl font-semibold">Combined Maintenance Bills</h2>
              
              <div className="flex flex-wrap gap-3 items-center">
                <Select 
                  value={selectedFlatNumber} 
                  onValueChange={handleFlatChange}
                  disabled={!selectedSocietyId || members.length === 0}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by Flat" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Flats</SelectItem>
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
                  onClick={() => setIsAutoBillGenerationDialogOpen(true)}
                  disabled={!selectedSocietyId || members.length === 0}
                  variant="default"
                >
                  <Calculator className="mr-2 h-4 w-4" />
                  Generate Combined Bills
                </Button>
                
                <Button onClick={() => setIsBillDialogOpen(true)} variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Society Bill
                </Button>
                
                <Button 
                  onClick={() => setIsFlatBillDialogOpen(true)}
                  disabled={!selectedSocietyId}
                  variant="outline"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Flat Bill
                </Button>
              </div>
            </div>
            
            <MaintenanceBillsTable 
              societyId={selectedSocietyId}
              flatNumber={selectedFlatNumber === 'all' ? undefined : selectedFlatNumber}
              onRefresh={handleMaintenanceBillSuccess}
              onDelete={handleDeleteBill}
              key={selectedFlatNumber + refreshBills}
            />
          </TabsContent>

          <TabsContent value="flat-bills" className="mt-6">
            <FlatBillsSection 
              societyId={selectedSocietyId}
              flatNumber={selectedFlatNumber === 'all' ? undefined : selectedFlatNumber}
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

          <TabsContent value="vendors" className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Vendor Service Visits</h2>
              
              <Button 
                onClick={() => setIsVendorServiceDialogOpen(true)}
                disabled={!selectedSocietyId}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Service Visit
              </Button>
            </div>
            
            <VendorServiceTable 
              societyId={selectedSocietyId}
              onRefresh={handleVendorServiceSuccess}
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
      
      <AutoBillGenerationDialog
        open={isAutoBillGenerationDialogOpen}
        onOpenChange={setIsAutoBillGenerationDialogOpen}
        societyId={selectedSocietyId}
        onSuccess={handleGenerateBillSuccess}
      />

      <GenerateBillDialog
        open={isGenerateBillDialogOpen}
        onOpenChange={setIsGenerateBillDialogOpen}
        societyId={selectedSocietyId}
        onSuccess={handleGenerateBillSuccess}
      />

      <VendorServiceDialog
        open={isVendorServiceDialogOpen}
        onOpenChange={setIsVendorServiceDialogOpen}
        societyId={selectedSocietyId}
        onSuccess={handleVendorServiceSuccess}
      />
    </PageLayout>
  );
};

export default MaintenancePage;
