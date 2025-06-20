import { useState, useEffect } from 'react';
import { Building, Plus, Edit, Trash, CreditCard, FilePlus, Calculator, Landmark } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import PageLayout from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
import BankAccountDialog from '@/components/societies/BankAccountDialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { 
  supabase, 
  getSocietiesTable, 
  deleteSocietyWithRelations, 
  getBranchSocieties,
  updateSocietyChargesDynamicColumns 
} from '@/integrations/supabase/client';
import { Society } from '@/lib/database.types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  address: z.string().min(5, { message: "Address must be at least 5 characters" }),
  manager_id: z.string().nullable(),
  branch_id: z.number().nullable(),
});

const chargesFormSchema = z.object({
  society_id: z.string(),
  maintenance_charge: z.number().min(0, { message: "Must be a positive number" }),
  stilt_charge: z.number().min(0, { message: "Must be a positive number" }),
  parking_charge: z.number().min(0, { message: "Must be a positive number" }),
  fine_charge: z.number().min(0, { message: "Must be a positive number" }),
  outstanding_charge: z.number().min(0, { message: "Must be a positive number" }),
  sqft_rate: z.number().min(0, { message: "Must be a positive number" }),
});

interface DynamicChargeColumn {
  id: string;
  name: string;
  value: number;
}

const SocietiesPage = () => {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isChargesDialogOpen, setIsChargesDialogOpen] = useState(false);
  const [isAddColumnDialogOpen, setIsAddColumnDialogOpen] = useState(false);
  const [isManageColumnsDialogOpen, setIsManageColumnsDialogOpen] = useState(false);
  const [isBankAccountDialogOpen, setIsBankAccountDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [managers, setManagers] = useState<{ id: string; name: string }[]>([]);
  const [selectedSociety, setSelectedSociety] = useState<Society | null>(null);
  const [societyCharges, setSocietyCharges] = useState<any[]>([]);
  const [adminBranchId, setAdminBranchId] = useState<number | null>(null);
  const [newColumnName, setNewColumnName] = useState('');
  const [dynamicColumns, setDynamicColumns] = useState<DynamicChargeColumn[]>([]);
  const [dynamicColumnValues, setDynamicColumnValues] = useState<Record<string, Record<string, number>>>({});
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [selectedBankAccount, setSelectedBankAccount] = useState<any>(null);
  const [isDataFetched, setIsDataFetched] = useState(false); // New state for data fetch status

  const isAdmin = user?.role === UserRole.ADMIN;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      address: '',
      manager_id: null,
      branch_id: null,
    },
  });

  const editForm = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      address: '',
      manager_id: null,
      branch_id: null,
    },
  });

  const chargesForm = useForm<z.infer<typeof chargesFormSchema>>({
    resolver: zodResolver(chargesFormSchema),
    defaultValues: {
      society_id: '',
      maintenance_charge: 0,
      stilt_charge: 0,
      parking_charge: 0,
      fine_charge: 0,
      outstanding_charge: 0,
      sqft_rate: 0,
    },
  });
  
  const [dynamicFormValues, setDynamicFormValues] = useState<Record<string, number>>({});

  useEffect(() => {
    const fetchAdminBranch = async () => {
      if (user && user.role === UserRole.ADMIN) {
        try {
          const { data, error } = await supabase
            .from('auth_users')
            .select('branch_id')
            .eq('id', user.id)
            .single();
          
          if (error) throw error;
          
          setAdminBranchId(data.branch_id);
          
          form.setValue('branch_id', data.branch_id);
        } catch (error) {
          console.error('Error fetching admin branch:', error);
        }
      }
    };

    fetchAdminBranch();
  }, [user, form]);

  const fetchSocieties = async () => {
    try {
      setIsLoading(true);
      
      if (isAdmin && adminBranchId) {
        const { data, error } = await getBranchSocieties(adminBranchId);
        
        if (error) throw error;
        
        setSocieties(data || []);
      } else {
        const { data, error } = await getSocietiesTable()
          .select('*');
        
        if (error) throw error;
        
        setSocieties(data || []);
      }
    } catch (error: any) {
      console.error('Error fetching societies:', error);
      toast.error('Failed to fetch societies');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSocietyCharges = async () => {
    try {
      const { data, error } = await supabase
        .from('society_charges')
        .select('*');
      
      if (error) throw error;
      
      setSocietyCharges(data || []);
      
      if (data && data.length > 0) {
        const extractedColumns: DynamicChargeColumn[] = [];
        const columnValues: Record<string, Record<string, number>> = {};
        
        data.forEach(charge => {
          const societyId = charge.society_id;
          columnValues[societyId] = {};
          
          Object.keys(charge).forEach(key => {
            if (!['id', 'society_id', 'maintenance_charge', 'stilt_charge', 'parking_charge', 
                 'fine_charge', 'outstanding_charge', 'sqft_rate', 'created_at', 'updated_at'].includes(key)) {
              
              const existingColumn = extractedColumns.find(col => col.id === key);
              if (!existingColumn) {
                extractedColumns.push({
                  id: key,
                  name: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                  value: 0
                });
              }
              
              columnValues[societyId][key] = charge[key] || 0;
            }
          });
        });
        
        setDynamicColumns(extractedColumns);
        setDynamicColumnValues(columnValues);
      }
    } catch (error: any) {
      console.error('Error fetching society charges:', error);
    }
  };

  const fetchManagers = async () => {
    try {
      let query = supabase
        .from('auth_users')
        .select('id, name')
        .eq('role', 'MANAGER')
        .eq('active', true);
      
      if (isAdmin && adminBranchId) {
        query = query.eq('branch_id', adminBranchId);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      setManagers(data || []);
    } catch (error: any) {
      console.error('Error fetching managers:', error);
    }
  };

  const fetchBankAccounts = async () => {
    try {
      const { data, error } = await supabase
        .from('society_bank_accounts')
        .select('*');
      
      if (error) throw error;
      
      setBankAccounts(data || []);
    } catch (error: any) {
      console.error('Error fetching bank accounts:', error);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setIsDataFetched(false);
      try {
        if (isAdmin && adminBranchId !== null) {
          await fetchSocieties();
          await fetchSocietyCharges();
          await fetchManagers();
          await fetchBankAccounts();
        } else if (!isAdmin) {
          await fetchSocieties();
          await fetchSocietyCharges();
          await fetchBankAccounts();
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setIsLoading(false);
        setIsDataFetched(true);
      }
    };

    if (isAdmin && adminBranchId !== null) {
      fetchData();
    } else if (!isAdmin) {
      fetchData();
    }
  }, [isAdmin, adminBranchId]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      
      const branchId = isAdmin && adminBranchId ? adminBranchId : values.branch_id;
      
      const { error } = await getSocietiesTable()
        .insert({
          name: values.name,
          address: values.address,
          manager_id: values.manager_id,
          branch_id: branchId,
        });
      
      if (error) throw error;
      
      toast.success('Society added successfully');
      form.reset();
      form.setValue('branch_id', branchId);
      setIsDialogOpen(false);
      fetchSocieties();
    } catch (error: any) {
      console.error('Error adding society:', error);
      toast.error(error.message || 'Failed to add society');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (society: Society) => {
    setSelectedSociety(society);
    editForm.reset({
      name: society.name,
      address: society.address,
      manager_id: society.manager_id,
      branch_id: society.branch_id,
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (society: Society) => {
    setSelectedSociety(society);
    setIsDeleteDialogOpen(true);
  };

  const onEditSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!selectedSociety) return;
    
    try {
      setIsLoading(true);
      
      const branchId = isAdmin && adminBranchId ? selectedSociety.branch_id : values.branch_id;
      
      const { error } = await getSocietiesTable()
        .update({
          name: values.name,
          address: values.address,
          manager_id: values.manager_id,
          branch_id: branchId,
        })
        .eq('id', selectedSociety.id);
      
      if (error) throw error;
      
      toast.success('Society updated successfully');
      editForm.reset();
      setIsEditDialogOpen(false);
      fetchSocieties();
    } catch (error: any) {
      console.error('Error updating society:', error);
      toast.error(error.message || 'Failed to update society');
    } finally {
      setIsLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedSociety) return;
    
    try {
      setIsLoading(true);
      
      const { error } = await deleteSocietyWithRelations(selectedSociety.id);
      
      if (error) throw error;
      
      toast.success('Society deleted successfully');
      setIsDeleteDialogOpen(false);
      fetchSocieties();
    } catch (error: any) {
      console.error('Error deleting society:', error);
      toast.error(error.message || 'Failed to delete society');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCharges = (society: Society) => {
    setSelectedSociety(society);
    
    const existingCharges = societyCharges.find(
      (charge) => charge.society_id === society.id
    );
    
    chargesForm.reset({
      society_id: society.id,
      maintenance_charge: existingCharges?.maintenance_charge || 0,
      stilt_charge: existingCharges?.stilt_charge || 0,
      parking_charge: existingCharges?.parking_charge || 0,
      fine_charge: existingCharges?.fine_charge || 0,
      outstanding_charge: existingCharges?.outstanding_charge || 0,
      sqft_rate: existingCharges?.sqft_rate || 0,
    });
    
    const dynamicValues: Record<string, number> = {};
    dynamicColumns.forEach(column => {
      dynamicValues[column.id] = dynamicColumnValues[society.id]?.[column.id] || 0;
    });
    setDynamicFormValues(dynamicValues);
    
    setIsChargesDialogOpen(true);
  };

  const onChargesSubmit = async (values: z.infer<typeof chargesFormSchema>) => {
    if (!selectedSociety) return;
    
    try {
      setIsLoading(true);
      
      const existingCharges = societyCharges.find(
        (charge) => charge.society_id === selectedSociety.id
      );
      
      const chargeData = {
        maintenance_charge: values.maintenance_charge,
        stilt_charge: values.stilt_charge,
        parking_charge: values.parking_charge,
        fine_charge: values.fine_charge,
        outstanding_charge: values.outstanding_charge,
        sqft_rate: values.sqft_rate,
      };
      
      const dynamicChargeData: Record<string, number> = {};
      Object.entries(dynamicFormValues).forEach(([columnId, value]) => {
        dynamicChargeData[columnId] = value;
      });
      
      if (existingCharges) {
        const { error } = await supabase
          .from('society_charges')
          .update({
            ...chargeData,
            ...dynamicChargeData
          })
          .eq('society_id', selectedSociety.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('society_charges')
          .insert({
            society_id: selectedSociety.id,
            ...chargeData,
            ...dynamicChargeData
          });
        
        if (error) throw error;
      }
      
      toast.success('Society charges updated successfully');
      chargesForm.reset();
      setDynamicFormValues({});
      setIsChargesDialogOpen(false);
      fetchSocietyCharges();
    } catch (error: any) {
      console.error('Error updating society charges:', error);
      toast.error(error.message || 'Failed to update society charges');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddColumn = () => {
    if (newColumnName.trim()) {
      const columnId = newColumnName.trim()
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '');
      
      const exists = dynamicColumns.some(col => col.id === columnId);
      if (exists) {
        toast.error('A column with this name already exists');
        return;
      }
      
      const newColumn: DynamicChargeColumn = {
        id: columnId,
        name: newColumnName.trim(),
        value: 0
      };
      
      setDynamicColumns([...dynamicColumns, newColumn]);
      setNewColumnName('');
      setIsAddColumnDialogOpen(false);
      
      toast.success('Column added successfully. Values will be updated when you save charges.');
    } else {
      toast.error('Column name cannot be empty');
    }
  };

  const handleRemoveColumn = async (columnId: string) => {
    try {
      setIsLoading(true);
      
      const updatedColumns = dynamicColumns.filter(col => col.id !== columnId);
      setDynamicColumns(updatedColumns);
      
      const updatedValues = { ...dynamicColumnValues };
      Object.keys(updatedValues).forEach(societyId => {
        if (updatedValues[societyId][columnId]) {
          delete updatedValues[societyId][columnId];
        }
      });
      setDynamicColumnValues(updatedValues);
      
      toast.success('Column removed successfully');
      
    } catch (error) {
      console.error('Error removing column:', error);
      toast.error('Failed to remove column');
    } finally {
      setIsLoading(false);
    }
  };

  const handleManageColumns = () => {
    setIsManageColumnsDialogOpen(true);
  };

  const handleBankAccount = (society: Society) => {
    setSelectedSociety(society);
    const existingAccount = bankAccounts.find(
      (account) => account.society_id === society.id
    );
    setSelectedBankAccount(existingAccount);
    setIsBankAccountDialogOpen(true);
  };

  const onBankAccountSave = async (values: any) => {
    if (!selectedSociety) return;
    
    try {
      setIsLoading(true);
      
      const accountData = {
        society_id: selectedSociety.id,
        ...values,
      };
      
      if (selectedBankAccount) {
        const { error } = await supabase
          .from('society_bank_accounts')
          .update(accountData)
          .eq('id', selectedBankAccount.id);
        
        if (error) throw error;
        
        toast.success('Bank account updated successfully');
      } else {
        const { error } = await supabase
          .from('society_bank_accounts')
          .insert(accountData);
        
        if (error) throw error;
        
        toast.success('Bank account added successfully');
      }
      
      fetchBankAccounts();
    } catch (error: any) {
      console.error('Error saving bank account:', error);
      toast.error(error.message || 'Failed to save bank account');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageLayout title="Societies" icon={<Building className="h-6 w-6" />}>
      {!isDataFetched ? ( // Show a loading indicator until data is fetched
        <div className="text-center py-10">
          <p>Loading data...</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <p className="text-muted-foreground">
              View and manage all societies in your organization.
            </p>
            
            {isAdmin && (
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Society
              </Button>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-2">Total Societies</h3>
              <div className="text-3xl font-bold text-primary">{societies.length}</div>
            </div>
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-2">Active Societies</h3>
              <div className="text-3xl font-bold text-green-500">{societies.filter(s => s.status === 'active').length}</div>
            </div>
            {/* <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-2">Pending Approval</h3>
              <div className="text-3xl font-bold text-amber-500">{societies.filter(s => s.status === 'pending').length}</div>
            </div> */}
          </div>
          
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">Society Directory</h3>
            {societies.length === 0 ? (
              <div className="text-center p-8 text-muted-foreground">
                No societies found. {isAdmin ? 'Add a society to get started.' : 'Contact your administrator for more information.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 font-medium">Name</th>
                      <th className="text-left py-2 font-medium">Address</th>
                      <th className="text-left py-2 font-medium">Status</th>
                      {isAdmin && <th className="text-left py-2 font-medium">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {societies.map((society) => (
                      <tr key={society.id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-3">{society.name}</td>
                        <td className="py-3">{society.address}</td>
                        <td className="py-3">
                          <span className={`inline-block px-2 py-1 rounded-full text-xs ${
                            society.status === 'active' 
                              ? 'bg-green-100 text-green-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {society.status}
                          </span>
                        </td>
                        {isAdmin && (
                          <td className="py-3">
                            <div className="flex space-x-2">
                              <Button variant="ghost" size="sm" onClick={() => handleEdit(society)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => handleDelete(society)}>
                                <Trash className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800" onClick={() => handleCharges(society)}>
                                <CreditCard className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="text-green-600 hover:text-green-800" onClick={() => handleBankAccount(society)}>
                                <Landmark className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {societies.length > 0 && (
            <>
              <div className="bg-card rounded-lg border p-6">
                <h3 className="font-medium mb-4">Society Charges</h3>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Society</TableHead>
                        {/* <TableHead>Maintenance</TableHead> */}
                        <TableHead>Rate per sq.ft</TableHead>
                        <TableHead>Stilt Charges</TableHead>
                        <TableHead>Parking Charges</TableHead>
                        <TableHead>Fine Charges</TableHead>
                        <TableHead>Outstanding</TableHead>
                        {dynamicColumns.map((column) => (
                          <TableHead key={`dynamic-column-${column.id}`}>
                            {column.name}
                          </TableHead>
                        ))}
                        {isAdmin && <TableHead>Actions</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {societies.map((society) => {
                        const charges = societyCharges.find(c => c.society_id === society.id) || {};
                        return (
                          <TableRow key={`charges-${society.id}`}>
                            <TableCell>{society.name}</TableCell>
                            {/* <TableCell>₹{charges.maintenance_charge || 0}</TableCell> */}
                            <TableCell>₹{charges.sqft_rate || 0}/sq.ft</TableCell>
                            <TableCell>₹{charges.stilt_charge || 0}</TableCell>
                            <TableCell>₹{charges.parking_charge || 0}</TableCell>
                            <TableCell>₹{charges.fine_charge || 0}</TableCell>
                            <TableCell>₹{charges.outstanding_charge || 0}</TableCell>
                            {dynamicColumns.map((column) => (
                              <TableCell key={`${society.id}-${column.id}`}>
                                ₹{dynamicColumnValues[society.id]?.[column.id] || 0}
                              </TableCell>
                            ))}
                            {isAdmin && (
                              <TableCell>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleCharges(society)}
                                >
                                  Update
                                </Button>
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
              
              <div className="bg-card rounded-lg border p-6">
                <h3 className="font-medium mb-4">Bank Account Details</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 font-medium">Society</th>
                        <th className="text-left py-2 font-medium">Bank Name</th>
                        <th className="text-left py-2 font-medium">Account Holder</th>
                        <th className="text-left py-2 font-medium">Account Number</th>
                        <th className="text-left py-2 font-medium">IFSC Code</th>
                        <th className="text-left py-2 font-medium">Account Type</th>
                        {isAdmin && <th className="text-left py-2 font-medium">Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {societies.map((society) => {
                        const bankAccount = bankAccounts.find(acc => acc.society_id === society.id);
                        return (
                          <tr key={`bank-${society.id}`} className="border-b last:border-0 hover:bg-muted/50">
                            <td className="py-3">{society.name}</td>
                            <td className="py-3">{bankAccount?.bank_name || '-'}</td>
                            <td className="py-3">{bankAccount?.account_holder_name || '-'}</td>
                            <td className="py-3">{bankAccount?.account_number || '-'}</td>
                            <td className="py-3">{bankAccount?.ifsc_code || '-'}</td>
                            <td className="py-3">
                              {bankAccount?.account_type ? (
                                <span className="capitalize">{bankAccount.account_type}</span>
                              ) : '-'}
                            </td>
                            {isAdmin && (
                              <td className="py-3">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleBankAccount(society)}
                                >
                                  {bankAccount ? 'Update' : 'Add'}
                                </Button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Society</DialogTitle>
            <DialogDescription>
              Create a new society and optionally assign a manager.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter society name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter society address" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="manager_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign Manager</FormLabel>
                    <Select 
                      value={field.value || undefined}
                      onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a manager (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {managers.map((manager) => (
                          <SelectItem key={manager.id} value={manager.id}>
                            {manager.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Adding...' : 'Add Society'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Society</DialogTitle>
            <DialogDescription>
              Update society details and assignments.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4 py-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter society name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter society address" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="manager_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign Manager</FormLabel>
                    <Select 
                      value={field.value || undefined}
                      onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a manager (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {managers.map((manager) => (
                          <SelectItem key={manager.id} value={manager.id}>
                            {manager.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsEditDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Updating...' : 'Update Society'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Society</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this society? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            {selectedSociety && (
              <div className="mb-4">
                <p><strong>Name:</strong> {selectedSociety.name}</p>
                <p><strong>Address:</strong> {selectedSociety.address}</p>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={isLoading}>
                {isLoading ? 'Deleting...' : 'Delete Society'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isChargesDialogOpen} onOpenChange={setIsChargesDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Society Charges</DialogTitle>
            <DialogDescription>
              Set standard charges for this society.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...chargesForm}>
            <form onSubmit={chargesForm.handleSubmit(onChargesSubmit)} className="space-y-4 py-4">
              {selectedSociety && (
                <div className="mb-2 text-sm font-medium">
                  Society: {selectedSociety.name}
                </div>
              )}
              
              {/* <FormField
                control={chargesForm.control}
                name="maintenance_charge"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Maintenance Charge (₹)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        placeholder="0.00" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              /> */}
              
              <FormField
                control={chargesForm.control}
                name="sqft_rate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rate per Sq.Ft (₹)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        placeholder="0.00" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={chargesForm.control}
                name="stilt_charge"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stilt Charge (₹)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        placeholder="0.00" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={chargesForm.control}
                name="parking_charge"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Parking Charge (₹)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        placeholder="0.00" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={chargesForm.control}
                name="fine_charge"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fine Charge (₹)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        placeholder="0.00" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={chargesForm.control}
                name="outstanding_charge"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Outstanding Charge (₹)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        placeholder="0.00" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {dynamicColumns.map((column) => (
                <FormItem key={`form-${column.id}`}>
                  <FormLabel>{column.name} (₹)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number"
                      value={dynamicFormValues[column.id] || 0}
                      onChange={(e) => {
                        setDynamicFormValues({
                          ...dynamicFormValues,
                          [column.id]: parseFloat(e.target.value) || 0
                        });
                      }}
                      placeholder="0.00"
                    />
                  </FormControl>
                </FormItem>
              ))}
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsChargesDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : 'Save Charges'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddColumnDialogOpen} onOpenChange={setIsAddColumnDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Charge Column</DialogTitle>
            <DialogDescription>
              Enter a name for the new charge column to be added to all societies.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddColumn();
            }}
            className="space-y-4 py-4"
          >
            <FormItem>
              <FormLabel>Column Name</FormLabel>
              <FormControl>
                <Input
                  value={newColumnName}
                  onChange={(e) => setNewColumnName(e.target.value)}
                  placeholder="E.g. Water Charge, Electricity Charge"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setIsAddColumnDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Column</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isManageColumnsDialogOpen} onOpenChange={setIsManageColumnsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Manage Charge Columns</DialogTitle>
            <DialogDescription>
              Add, edit or remove custom charge columns for societies.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {dynamicColumns.length === 0 ? (
              <p className="text-center text-muted-foreground">
                No custom columns yet. Add a column to get started.
              </p>
            ) : (
              <div className="space-y-2">
                {dynamicColumns.map((column) => (
                  <div key={`manage-${column.id}`} className="flex items-center justify-between p-2 border rounded">
                    <span>{column.name}</span>
                    <Button 
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleRemoveColumn(column.id)}
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            
            <div className="mt-4">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setIsManageColumnsDialogOpen(false);
                  setIsAddColumnDialogOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New Column
              </Button>
            </div>
            
            <DialogFooter className="mt-4">
              <Button onClick={() => setIsManageColumnsDialogOpen(false)}>
                Done
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <BankAccountDialog
        isOpen={isBankAccountDialogOpen}
        onClose={() => setIsBankAccountDialogOpen(false)}
        society={selectedSociety}
        onSave={onBankAccountSave}
        isLoading={isLoading}
        existingAccount={selectedBankAccount}
      />
    </PageLayout>
  );
};

export default SocietiesPage;
