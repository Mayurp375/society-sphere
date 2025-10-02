import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Plus, CreditCard, Loader } from 'lucide-react';

import { Society } from '@/lib/database.types';
import {
  getSocieties,
  addSociety,
  updateSociety,
  deleteSociety,
} from '@/lib/database-operations-societies';
import { useAuth } from '@/contexts/AuthContext';
import { useSociety } from '@/contexts/SocietyContext';

import PageLayout from '@/components/layout/PageLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { useForm } from 'react-hook-form';
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

import BankAccountList from '@/components/societies/BankAccountList';
import { 
  getSocietyBankAccounts, 
  addSocietyBankAccount, 
  updateSocietyBankAccount, 
  deleteSocietyBankAccount,
  type SocietyBankAccount 
} from '@/lib/database-operations-bank';
import BankAccountDialog from '@/components/societies/BankAccountDialog';
import AddChargeCategoryDialog from '@/components/societies/AddChargeCategoryDialog';
import SocietyChargesTable from '@/components/societies/SocietyChargesTable';
import WingsFlatsShopsTable from '@/components/societies/WingsFlatsShopsTable';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/lib/types';
import { mapStringToUserRole } from '@/lib/utils';

interface SocietyFormValues {
  name: string;
  address: string;
  registration_no: string;
  status: string;
  manager_id?: string | null;
  branch_id?: number | null;
  wings: string[];
}

// Use Record<string, number> for flexible charge categories
type SocietyCharges = Record<string, number>;
type ChargePatterns = Record<string, boolean>;

interface Manager {
  id: string;
  name: string;
  email: string;
}

const societySchema = z.object({
  name: z.string().min(2, {
    message: "Society name must be at least 2 characters.",
  }),
  address: z.string().min(10, {
    message: "Address must be at least 10 characters.",
  }),
  registration_no: z.string().min(2, {
    message: "Registration No must be at least 2 characters.",
  }),
  status: z.enum(['active', 'inactive']),
  manager_id: z.string().nullable().optional(),
  branch_id: z.number().nullable().optional(),
  wings: z.array(z.string()).optional(),
})

const SocietiesPage = () => {
  const [societies, setSocieties] = useState<Society[]>([]);
  const [selectedSociety, setSelectedSociety] = useState<Society | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSocietyLoading, setIsSocietyLoading] = useState(false);
  const [bankAccounts, setBankAccounts] = useState<SocietyBankAccount[]>([]);
  const [selectedBankAccount, setSelectedBankAccount] = useState<SocietyBankAccount | null>(null);
  const [isBankAccountDialogOpen, setIsBankAccountDialogOpen] = useState(false);
  const [isBankAccountLoading, setIsBankAccountLoading] = useState(false);
  const [loadingBankAccounts, setLoadingBankAccounts] = useState(false);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [societyCharges, setSocietyCharges] = useState<SocietyCharges>({});
  const [chargePatterns, setChargePatterns] = useState<ChargePatterns>({});
  const [isChargesDialogOpen, setIsChargesDialogOpen] = useState(false);
  const [isAddCategoryDialogOpen, setIsAddCategoryDialogOpen] = useState(false);
  const [isChargesLoading, setIsChargesLoading] = useState(false);
  const [expandedSocietyId, setExpandedSocietyId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("wings");

  const { user } = useAuth();
  const { selectedSocietyId, setSelectedSocietyId } = useSociety();

  const societyForm = useForm<SocietyFormValues>({
    resolver: zodResolver(societySchema),
    defaultValues: {
      name: "",
      address: "",
      registration_no: "",
      status: "active",
      manager_id: null,
      branch_id: null,
      wings: [],
    },
  })

  // Tag input state for wings
  const [wingInput, setWingInput] = useState("");

  // Add this helper for generating flat numbers (for demo)
  function generateFlats(num: number) {
    return Array.from({ length: num }, (_, i) => `Flat ${i + 1}`);
  }

  const fetchSocieties = async () => {
    console.log('fetchSocieties called');
    setIsSocietyLoading(true);
    try {
      let societies: Society[] = [];
      if (user?.role === UserRole.SUPER_ADMIN) {
        societies = await getSocieties();
      } else if (user?.branchId) {
        // Only fetch societies for the user's branch
        societies = await getSocietiesByBranch(user.branchId);
      }
      setSocieties(societies);
    } catch (error) {
      console.error('Error fetching societies:', error);
      toast.error('Failed to load societies');
    } finally {
      setIsSocietyLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      let query = supabase
        .from('auth_users')
        .select('id, name, email')
        .eq('role', 'MANAGER');
      
      // Filter managers by branch for admin users
      if (mapStringToUserRole(user?.role) === UserRole.ADMIN && user.branchId) {
        query = query.eq('branch_id', user.branchId);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching managers:', error);
        return;
      }
      
      setManagers(data || []);
    } catch (error) {
      console.error('Error fetching managers:', error);
    }
  };

  const fetchSocietyCharges = async (societyId: string) => {
    if (!societyId) return;
    
    setIsChargesLoading(true);
    try {
      const { data, error } = await supabase
        .from('society_charges')
        .select('*')
        .eq('society_id', societyId)
        .single();
      
      if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows returned"
        console.error('Error fetching society charges:', error);
        toast.error('Failed to load society charges');
        return;
      }
      
      if (data) {
        // Extract the predefined charge fields and custom charges, excluding maintenance_charge, outstanding_charge and sqft_rate
        const { id, society_id, created_at, updated_at, custom_charges, charge_patterns, outstanding_charge, sqft_rate, ...predefinedCharges } = data;
        
        // Combine predefined charges with custom charges (excluding the removed fields)
        const allCharges = {
          ...predefinedCharges,
          ...(custom_charges as Record<string, number> || {})
        };
        
        setSocietyCharges(allCharges);
        setChargePatterns((charge_patterns as ChargePatterns) || {});
      } else {
        // Set default charges if no data exists (excluding maintenance_charge, outstanding_charge and sqft_rate)
        setSocietyCharges({
          parking_charge: 0,
          stilt_charge: 0,
          fine_charge: 0,
          interest_rate: 0,
          sinking_charge: 0,
          repairing_charge: 0,
        });
        setChargePatterns({});
      }
    } catch (error) {
      console.error('Error fetching society charges:', error);
      toast.error('Failed to load society charges');
    } finally {
      setIsChargesLoading(false);
    }
  };

  const handleSocietySave = async (formData: SocietyFormValues) => {
    setIsSocietyLoading(true);
    try {
      // Auto-set branch ID for admins when creating new society
      let branchId = formData.branch_id;
      
      if (!selectedSociety && user?.role === 'ADMIN' && !branchId && user.branchId) {
        branchId = user.branchId;
      }
      
      const societyData = {
        name: formData.name,
        address: formData.address,
        registration_no: formData.registration_no,
        status: formData.status,
        manager_id: formData.manager_id === 'none' ? null : formData.manager_id || null,
        branch_id: branchId,
        wings: formData.wings || [],
      };

      if (selectedSociety) {
        // Update existing society
        await updateSociety(selectedSociety.id, societyData);
        toast.success('Society updated successfully');
      } else {
        // Add new society
        await addSociety(societyData);
        toast.success('Society added successfully');
      }
      await fetchSocieties();
      setIsDialogOpen(false);
      setSelectedSociety(null);
    } catch (error) {
      console.error('Error saving society:', error);
      toast.error('Failed to save society');
    } finally {
      setIsSocietyLoading(false);
    }
  };

  const handleSocietyEdit = (society: Society) => {
    setSelectedSociety(society);
    let wingsArr: string[] = [];
    if (Array.isArray(society.wings)) {
      wingsArr = society.wings.filter((w): w is string => typeof w === 'string');
    } else if (typeof society.wings === 'string') {
      try {
        const parsed = JSON.parse(society.wings);
        if (Array.isArray(parsed)) {
          wingsArr = parsed.filter((w): w is string => typeof w === 'string');
        }
      } catch {}
    }
    societyForm.reset({
      name: society.name,
      address: society.address,
      registration_no: society.registration_no || "",
      status: society.status,
      manager_id: society.manager_id || 'none',
      branch_id: society.branch_id,
      wings: wingsArr,
    });
    setIsDialogOpen(true);
  };

  const handleSocietyDelete = async () => {
    if (!selectedSociety) return;

    try {
      await deleteSociety(selectedSociety.id);
      toast.success('Society deleted successfully');
      await fetchSocieties();

      // If the deleted society was selected, reset selectedSocietyId to a valid one
      if (selectedSocietyId === selectedSociety.id) {
        const filteredSocieties = societies.filter(s => s.id !== selectedSociety.id);
        if (filteredSocieties.length > 0) {
          setSelectedSocietyId(filteredSocieties[0].id);
          localStorage.setItem('selectedSocietyId', filteredSocieties[0].id);
        } else {
          setSelectedSocietyId('');
          localStorage.removeItem('selectedSocietyId');
        }
      }
    } catch (error) {
      console.error('Error deleting society:', error);
      toast.error('Failed to delete society');
    } finally {
      setSelectedSociety(null);
    }
  };

  const handleAddSociety = () => {
    setSelectedSociety(null);
    
    // Pre-set branch ID for admin users
    const defaultBranchId = (user?.role === 'ADMIN' && user.branchId) ? user.branchId : null;
    
    societyForm.reset({
      name: "",
      address: "",
      status: "active",
      manager_id: 'none',
      branch_id: defaultBranchId,
      wings: [],
    });
    setIsDialogOpen(true);
  };

  const fetchBankAccounts = async (societyId: string) => {
    if (!societyId) return;
    
    setLoadingBankAccounts(true);
    try {
      const accounts = await getSocietyBankAccounts(societyId);
      setBankAccounts(accounts);
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
      toast.error('Failed to load bank accounts');
    } finally {
      setLoadingBankAccounts(false);
    }
  };

  const handleBankAccountSave = async (formData: any) => {
    const currentSociety = societies.find(s => s.id === selectedSocietyId);
    if (!currentSociety) return;

    setIsBankAccountLoading(true);
    try {
      if (selectedBankAccount) {
        // Update existing account
        await updateSocietyBankAccount(selectedBankAccount.id, formData);
        toast.success('Bank account updated successfully');
      } else {
        // Add new account
        await addSocietyBankAccount({
          ...formData,
          society_id: currentSociety.id,
        });
        toast.success('Bank account added successfully');
      }
      
      await fetchBankAccounts(currentSociety.id);
      setIsBankAccountDialogOpen(false);
      setSelectedBankAccount(null);
    } catch (error) {
      console.error('Error saving bank account:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save bank account');
    } finally {
      setIsBankAccountLoading(false);
    }
  };

  const handleBankAccountEdit = (account: SocietyBankAccount) => {
    setSelectedBankAccount(account);
    setIsBankAccountDialogOpen(true);
  };

  const handleBankAccountDelete = async (accountId: string) => {
    const currentSociety = societies.find(s => s.id === selectedSocietyId);
    if (!currentSociety) return;

    try {
      await deleteSocietyBankAccount(accountId);
      toast.success('Bank account deleted successfully');
      await fetchBankAccounts(currentSociety.id);
    } catch (error) {
      console.error('Error deleting bank account:', error);
      toast.error('Failed to delete bank account');
    }
  };

  const handleAddBankAccount = () => {
    setSelectedBankAccount(null);
    setIsBankAccountDialogOpen(true);
  };

  const getManagerName = (managerId: string | null) => {
    if (!managerId) return 'No Manager';
    const manager = managers.find(m => m.id === managerId);
    return manager ? manager.name : 'Unknown Manager';
  };



  const handleChargesSave = async (charges: SocietyCharges, patterns: ChargePatterns) => {
    const currentSociety = societies.find(s => s.id === selectedSocietyId);
    if (!currentSociety) return;

    setIsChargesLoading(true);
    try {
      // Check if society charges exist
      const { data: existingCharges, error: fetchError } = await supabase
        .from('society_charges')
        .select('id')
        .eq('society_id', currentSociety.id)
        .single();
      
      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }
      
      // Separate predefined and custom charges (excluding maintenance_charge, outstanding_charge and sqft_rate)
      const predefinedKeys = ['parking_charge', 'stilt_charge', 'fine_charge', 'interest_rate', 'sinking_charge', 'repairing_charge'];
      const predefinedCharges: Record<string, number> = {};
      const customCharges: Record<string, number> = {};
      
      Object.entries(charges).forEach(([key, value]) => {
        if (predefinedKeys.includes(key)) {
          predefinedCharges[key] = value || 0;
        } else {
          customCharges[key] = value || 0;
        }
      });
      
      const updateData = {
        ...predefinedCharges,
        custom_charges: customCharges,
        charge_patterns: patterns
      };
      
      if (existingCharges) {
        // Update existing charges
        const { error: updateError } = await supabase
          .from('society_charges')
          .update(updateData)
          .eq('society_id', currentSociety.id);
          
        if (updateError) throw updateError;
      } else {
        // Insert new charges
        const { error: insertError } = await supabase
          .from('society_charges')
          .insert({
            society_id: currentSociety.id,
            ...updateData
          });
          
        if (insertError) throw insertError;
      }
      
      setSocietyCharges(charges);
      setChargePatterns(patterns);
      toast.success('Charges updated successfully');
    } catch (error) {
      console.error('Error updating charges:', error);
      toast.error('Failed to update charges');
    } finally {
      setIsChargesLoading(false);
    }
  };

  const handleAddChargeCategory = async (categoryName: string, amount: number) => {
    const currentSociety = societies.find(s => s.id === selectedSocietyId);
    if (!currentSociety) return;

    setIsChargesLoading(true);
    try {
      // Convert category name to a key format
      const key = categoryName.trim().toLowerCase().replace(/\s+/g, "_");
      
      // Check if category already exists
      if (societyCharges.hasOwnProperty(key)) {
        toast.error(`Category "${categoryName}" already exists. Please use "Edit Charges" to modify it.`);
        return;
      }
      
      const newCharges = {
        ...societyCharges,
        [key]: amount
      };
      
      // Check if society charges exist
      const { data: existingCharges, error: fetchError } = await supabase
        .from('society_charges')
        .select('id, custom_charges, charge_patterns')
        .eq('society_id', currentSociety.id)
        .single();
      
      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }
      
      // Separate predefined and custom charges (excluding maintenance_charge, outstanding_charge and sqft_rate)
      const predefinedKeys = ['parking_charge', 'stilt_charge', 'fine_charge', 'interest_rate', 'sinking_charge', 'repairing_charge'];
      const predefinedCharges: Record<string, number> = {};
      const customCharges: Record<string, number> = {};
      
      Object.entries(newCharges).forEach(([chargeKey, value]) => {
        if (predefinedKeys.includes(chargeKey)) {
          predefinedCharges[chargeKey] = value || 0;
        } else {
          customCharges[chargeKey] = value || 0;
        }
      });
      
      const updateData = {
        ...predefinedCharges,
        custom_charges: customCharges,
        charge_patterns: existingCharges?.charge_patterns || chargePatterns
      };
      
      if (existingCharges) {
        // Update existing charges
        const { error: updateError } = await supabase
          .from('society_charges')
          .update(updateData)
          .eq('society_id', currentSociety.id);
          
        if (updateError) throw updateError;
      } else {
        // Insert new charges
        const { error: insertError } = await supabase
          .from('society_charges')
          .insert({
            society_id: currentSociety.id,
            ...updateData
          });
          
        if (insertError) throw insertError;
      }
      
      setSocietyCharges(newCharges);
      toast.success(`Added charge category: ${categoryName}`);
      setIsAddCategoryDialogOpen(false);
    } catch (error) {
      console.error('Error adding charge category:', error);
      toast.error('Failed to add charge category');
    } finally {
      setIsChargesLoading(false);
    }
  };

  // Fetch societies based on user role and branch_id
  useEffect(() => {
    async function fetchSocietiesForUser() {
      if (!user) {
        setSocieties([]);
        return;
      }

      let query = supabase.from('societies').select('*').order('name');

      switch (user.role) {
        case UserRole.SUPER_ADMIN:
          // No filters needed
          break;
        case UserRole.ADMIN:
          if (user.branchId) query = query.eq('branch_id', user.branchId);
          break;
        case UserRole.MANAGER:
          if (user.branchId) {
            query = query.eq('branch_id', user.branchId).eq('manager_id', user.id);
          }
          break;
        default:
          setSocieties([]);
          return;
      }

      const { data: societies, error } = await query;
      const result = !error && societies ? societies : [];

      // Ensure wings is always string[]
      const societiesWithStringWings = result.map(society => ({
        ...society,
        wings: Array.isArray(society.wings)
          ? society.wings.map(w => typeof w === 'string' ? w : String(w))
          : typeof society.wings === 'string'
            ? [society.wings]
            : []
      }));

      setSocieties(societiesWithStringWings);

      const savedSocietyId = localStorage.getItem('selectedSocietyId');
      if (result.length > 0 && !selectedSocietyId && !savedSocietyId) {
        const firstId = result[0].id;
        setSelectedSocietyId(firstId);
        localStorage.setItem('selectedSocietyId', firstId);
      }
    }

    fetchSocietiesForUser();
    fetchManagers();
    // eslint-disable-next-line
  }, [user]);

  // Use selectedSocietyId from context instead of local state
  useEffect(() => {
    if (selectedSocietyId) {
      fetchBankAccounts(selectedSocietyId);
      fetchSocietyCharges(selectedSocietyId);
    } else {
      setBankAccounts([]);
      setSocietyCharges({});
    }
  }, [selectedSocietyId]);

  // Get current society from selectedSocietyId
  const currentSociety = societies.find(s => s.id === selectedSocietyId);

  const [wingTable, setWingTable] = useState<{ wings: string[]; flats: string[] }>(() => ({
    wings: currentSociety?.wings || [],
    flats: generateFlats(2), // Start with 2 rows
  }));

  // Sync wingTable with currentSociety wings
  useEffect(() => {
    setWingTable((prev) => ({
      wings: currentSociety?.wings || [],
      flats: prev.flats.length ? prev.flats : generateFlats(2),
    }));
  }, [currentSociety?.wings]);

  const handleAddWingColumn = () => {
    if (wingTable.wings.length < 15) {
      setWingTable((prev) => ({
        ...prev,
        wings: [...prev.wings, `Wing ${prev.wings.length + 1}`],
      }));
    }
  };

  const handleAddFlatRow = () => {
    setWingTable((prev) => ({
      ...prev,
      flats: [...prev.flats, `Flat ${prev.flats.length + 1}`],
    }));
  };

  return (
    <PageLayout title="Societies Management">
      <div className="space-y-4 sm:space-y-6 lg:space-y-8">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Societies</CardTitle>
              <Button onClick={handleAddSociety} disabled={isSocietyLoading}>
                Add Society
              </Button>
            </div>
            <CardDescription>Manage societies and their details</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead />
                  <TableHead>Name</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Registration No</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {societies.map((society) => (
                  <>
                    <TableRow
                      key={society.id}
                      className="cursor-pointer hover:bg-muted"
                      onClick={() =>
                        setExpandedSocietyId(
                          expandedSocietyId === society.id ? null : society.id
                        )
                      }
                    >
                      <TableCell className="w-8">
                        {expandedSocietyId === society.id ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </TableCell>
                      <TableCell>{society.name}</TableCell>
                      <TableCell>{society.address}</TableCell>
                      <TableCell>{society.registration_no || '-'}</TableCell>
                      <TableCell>{getManagerName(society.manager_id)}</TableCell>
                      <TableCell>
                        <Badge variant={society.status === 'active' ? 'default' : 'destructive'}>
                          {society.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSocietyEdit(society);
                          }}
                        >
                          Edit
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedSociety(society);
                              }}
                            >
                              Delete
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete the society
                                and remove all its data.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={handleSocietyDelete}>Continue</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                    {expandedSocietyId === society.id && (
                      <TableRow>
                        <TableCell colSpan={7} className="bg-muted/40 p-0">
                          <div className="p-4">
                            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                              <TabsList>
                                <TabsTrigger value="wings">Wings & Flats</TabsTrigger>
                                <TabsTrigger value="charges">Society Charges</TabsTrigger>
                                <TabsTrigger value="bank">Society Bank Accounts</TabsTrigger>
                                <TabsTrigger value="info">Society Info</TabsTrigger>
                              </TabsList>
                              <TabsContent value="wings">
                                <WingsFlatsShopsTable
                                  wings={society.wings || []}
                                  flatsAndShops={society.flats_and_shops}
                                  onSave={async (flatsAndShops) => {
                                    await updateSociety(society.id, {
                                      flats_and_shops: flatsAndShops,
                                      wings: flatsAndShops.split(',').map(entry => entry.split(':')[0])
                                    });
                                    await fetchSocieties();
                                  }}
                                />
                              </TabsContent>
                              <TabsContent value="charges">
                                <div className="flex justify-end mb-2">
                                  <Button
                                    variant="default"
                                    onClick={() => setIsAddCategoryDialogOpen(true)}
                                    disabled={isChargesLoading}
                                  >
                                    + Add Charges Category
                                  </Button>
                                </div>
                                <SocietyChargesTable
                                  charges={societyCharges}
                                  chargePatterns={chargePatterns}
                                  onSave={handleChargesSave}
                                  isLoading={isChargesLoading}
                                />
                              </TabsContent>
                              <TabsContent value="bank">
                                <div className="flex justify-end mb-2">
                                  <Button
                                    onClick={handleAddBankAccount}
                                    disabled={bankAccounts.length >= 4}
                                    className="flex items-center gap-2"
                                  >
                                    <Plus className="h-4 w-4" />
                                    Add Account
                                  </Button>
                                </div>
                                <BankAccountList
                                  accounts={bankAccounts}
                                  onEdit={handleBankAccountEdit}
                                  onDelete={handleBankAccountDelete}
                                  isLoading={loadingBankAccounts}
                                />
                              </TabsContent>
                              <TabsContent value="info">
                                {/* Society Info UI */}
                                <form
                                  onSubmit={async (e) => {
                                    e.preventDefault();
                                    const formData = new FormData(e.currentTarget);
                                    const updateData: Record<string, string> = {};
                                    ["phone_no", "email_id", "pan", "tan", "gstin"].forEach((field) => {
                                      updateData[field] = formData.get(field) as string;
                                    });
                                    await updateSociety(society.id, updateData);
                                    toast.success("Society info updated");
                                    await fetchSocieties();
                                  }}
                                  className="space-y-4"
                                >
                                  <div className="mb-2">
                                    <span className="font-semibold">Name:</span> {society.name}
                                  </div>
                                  <div className="mb-2">
                                    <span className="font-semibold">Address:</span> {society.address}
                                  </div>
                                  <div className="mb-2">
                                    <span className="font-semibold">Registration No:</span> {society.registration_no}
                                  </div>
                                  <div className="mb-2">
                                    <span className="font-semibold">Manager:</span> {getManagerName(society.manager_id)}
                                  </div>
                                  <div className="mb-2">
                                    <span className="font-semibold">Status:</span> {society.status}
                                  </div>
                                  {/* Editable fields for admin */}
                                  {user?.role === UserRole.ADMIN && (
                                    <>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                          <label className="block text-sm font-medium mb-1">Phone No</label>
                                          <Input
                                            name="phone_no"
                                            defaultValue={society.phone_no || ""}
                                            placeholder="Enter phone number"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-sm font-medium mb-1">Email Id</label>
                                          <Input
                                            name="email_id"
                                            defaultValue={society.email_id || ""}
                                            placeholder="Enter email address"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-sm font-medium mb-1">PAN</label>
                                          <Input
                                            name="pan"
                                            defaultValue={society.pan || ""}
                                            placeholder="Enter PAN"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-sm font-medium mb-1">TAN</label>
                                          <Input
                                            name="tan"
                                            defaultValue={society.tan || ""}
                                            placeholder="Enter TAN"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-sm font-medium mb-1">GSTIN</label>
                                          <Input
                                            name="gstin"
                                            defaultValue={society.gstin || ""}
                                            placeholder="Enter GSTIN"
                                          />
                                        </div>
                                      </div>
                                      <Button type="submit" className="mt-4">
                                        Save Info
                                      </Button>
                                    </>
                                  )}
                                </form>
                              </TabsContent>
                            </Tabs>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Society Charges Section */}
        {currentSociety && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Society Charges</CardTitle>
                  <CardDescription>
                    Manage charges for {currentSociety.name}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="default"
                    onClick={() => setIsAddCategoryDialogOpen(true)}
                    disabled={isChargesLoading}
                  >
                    + Add Charges Category
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {Object.keys(societyCharges).length > 0 ? (
                <SocietyChargesTable 
                  charges={societyCharges} 
                  chargePatterns={chargePatterns}
                  onSave={handleChargesSave}
                  isLoading={isChargesLoading}
                />
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No charges configured for this society.
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Bank Account Details Section */}
        {currentSociety && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Bank Account Details
                  </CardTitle>
                  <CardDescription>
                    Manage bank accounts for {currentSociety.name}
                  </CardDescription>
                </div>
                <Button 
                  onClick={handleAddBankAccount}
                  disabled={bankAccounts.length >= 4}
                  className="flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Account
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <BankAccountList
                accounts={bankAccounts}
                onEdit={handleBankAccountEdit}
                onDelete={handleBankAccountDelete}
                isLoading={loadingBankAccounts}
              />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Society Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={() => setIsDialogOpen(false)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{selectedSociety ? 'Edit Society' : 'Add Society'}</DialogTitle>
            <DialogDescription>
              {selectedSociety ? 'Edit the society details' : 'Create a new society'}
            </DialogDescription>
          </DialogHeader>
          <Form {...societyForm}>
            <form onSubmit={societyForm.handleSubmit(handleSocietySave)} className="space-y-4">
              <FormField
                control={societyForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Society Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Society Address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyForm.control}
                name="registration_no"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Registration No</FormLabel>
                    <FormControl>
                      <Input placeholder="Registration Number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyForm.control}
                name="manager_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Manager</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || "none"}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a manager" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">No Manager</SelectItem>
                        {managers
                          .filter((manager) => manager.id && manager.id.trim() !== '')
                          .map((manager) => (
                            <SelectItem key={manager.id} value={manager.id}>
                              {manager.name} ({manager.email})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Wings Tag Input */}
              <FormField
                control={societyForm.control}
                name="wings"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Add Wings</FormLabel>
                    <div
                      className="flex flex-wrap items-center gap-2 border rounded px-2 py-1 min-h-[40px] bg-background"
                      onClick={() => {
                        // Focus input on container click
                        const input = document.getElementById('wing-input');
                        if (input) input.focus();
                      }}
                    >
                      {field.value && field.value.map((wing, idx) => (
                        <div
                          key={wing + idx}
                          className="flex items-center bg-primary/10 rounded px-2 py-1 text-sm mr-1 mb-1"
                        >
                          <span>{wing}</span>
                          <button
                            type="button"
                            className="ml-1 text-red-500 hover:text-red-700"
                            onClick={e => {
                              e.stopPropagation();
                              const newWings = field.value.filter((w: string, i: number) => i !== idx);
                              field.onChange(newWings);
                            }}
                            aria-label={`Remove ${wing}`}
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                      <input
                        id="wing-input"
                        type="text"
                        className="flex-1 min-w-[100px] border-none outline-none bg-transparent py-1"
                        placeholder="Type and press Enter or comma"
                        value={wingInput}
                        onChange={e => setWingInput(e.target.value)}
                        onKeyDown={e => {
                          if (["Enter", ",", "Tab"].includes(e.key)) {
                            e.preventDefault();
                            const word = wingInput.trim().replace(/,$/, "");
                            if (word && !(field.value || []).includes(word)) {
                              field.onChange([...(field.value || []), word]);
                            }
                            setWingInput("");
                          } else if (e.key === "Backspace" && !wingInput && field.value && field.value.length > 0) {
                            // Remove last tag on backspace
                            field.onChange(field.value.slice(0, -1));
                          }
                        }}
                        onBlur={() => {
                          // Add tag on blur if any
                          const word = wingInput.trim().replace(/,$/, "");
                          if (word && !(field.value || []).includes(word)) {
                            field.onChange([...(field.value || []), word]);
                          }
                          setWingInput("");
                        }}
                      />
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit" disabled={isSocietyLoading}>
                  {isSocietyLoading ? (
                    <>
                      Saving...
                      <Loader className="ml-2 h-4 w-4 animate-spin" />
                    </>
                  ) : (
                    selectedSociety ? 'Update Society' : 'Save Society'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Bank Account Dialog */}
      <BankAccountDialog
        isOpen={isBankAccountDialogOpen}
        onClose={() => {
          setIsBankAccountDialogOpen(false);
          setSelectedBankAccount(null);
        }}
        society={currentSociety}
        onSave={handleBankAccountSave}
        isLoading={isBankAccountLoading}
        existingAccount={selectedBankAccount}
        accountCount={bankAccounts.length}
      />

      {/* Add Charge Category Dialog */}
      <AddChargeCategoryDialog
        isOpen={isAddCategoryDialogOpen}
        onClose={() => setIsAddCategoryDialogOpen(false)}
        onAdd={handleAddChargeCategory}
        isLoading={isChargesLoading}
      />
    </PageLayout>
  );
};

async function getSocietiesByBranch(branchId: number): Promise<Society[]> {
  const { data, error } = await supabase
    .from('societies')
    .select('*')
    .eq('branch_id', branchId)
    .order('name');
  if (error || !data) {
    console.error('Error fetching societies by branch:', error);
    return [];
  }
  // Ensure wings is always string[]
  return data.map(society => ({
    ...society,
    wings: Array.isArray(society.wings)
      ? society.wings.map(w => typeof w === 'string' ? w : String(w))
      : typeof society.wings === 'string'
        ? [society.wings]
        : []
  }));
}

export default SocietiesPage;

