import { useState, useEffect } from 'react';
import { Plus, Search, Building, Users, Settings, Eye, Trash2, Calculator } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import PageLayout from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import ChargesDialog from '@/components/societies/ChargesDialog';
import SocietyChargesTable from '@/components/societies/SocietyChargesTable';
import BankAccountList from '@/components/societies/BankAccountList';
import AddChargeCategoryDialog from '@/components/societies/AddChargeCategoryDialog';

interface Society {
  id: string;
  name: string;
  address: string;
  status: string;
  branch_id?: number;
  manager_id?: string;
  created_at?: string;
  manager?: {
    name: string;
    email: string;
  };
  _count?: {
    members: number;
  };
}

interface Manager {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

interface Branch {
  id: number;
  name: string;
  client_name: string;
}

interface ChargePatterns {
  [key: string]: any;
}

const formSchema = z.object({
  name: z.string().min(2, { message: "Society name must be at least 2 characters" }),
  address: z.string().min(5, { message: "Address must be at least 5 characters" }),
  manager_id: z.string().optional(),
  branch_id: z.string().optional(),
});

const SocietiesPage = () => {
  const { user } = useAuth();
  const [societies, setSocieties] = useState<Society[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isChargesDialogOpen, setIsChargesDialogOpen] = useState(false);
  const [isAddChargeDialogOpen, setIsAddChargeDialogOpen] = useState(false);
  const [selectedSociety, setSelectedSociety] = useState<Society | null>(null);
  const [chargePatterns, setChargePatterns] = useState<ChargePatterns>({});

  const isAdmin = user?.role === UserRole.ADMIN;
  const isManager = user?.role === UserRole.MANAGER;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      address: '',
      manager_id: '',
      branch_id: '',
    },
  });

  useEffect(() => {
    fetchSocieties();
    if (isAdmin) {
      fetchManagers();
      fetchBranches();
    }
  }, [isAdmin]);

  const fetchSocieties = async () => {
    try {
      setIsLoading(true);
      
      let query = supabase
        .from('societies')
        .select(`
          *,
          manager:manager_id (
            name,
            email
          )
        `);

      // Filter based on user role
      if (user?.role === UserRole.MANAGER && user.societyId) {
        query = query.eq('id', user.societyId);
      } else if (isAdmin && user?.branchId) {
        query = query.eq('branch_id', user.branchId);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      setSocieties(data || []);
    } catch (error: any) {
      console.error('Error fetching societies:', error);
      toast.error('Failed to fetch societies');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      let query = supabase
        .from('auth_users')
        .select('id, name, email, phone')
        .eq('role', 'manager');

      if (user?.branchId) {
        query = query.eq('branch_id', user.branchId);
      }

      const { data, error } = await query;

      if (error) throw error;
      setManagers(data || []);
    } catch (error) {
      console.error('Error fetching managers:', error);
    }
  };

  const fetchBranches = async () => {
    try {
      let query = supabase
        .from('branches')
        .select('id, name, client_name')
        .eq('status', 'active');

      const { data, error } = await query;

      if (error) throw error;
      setBranches(data || []);
    } catch (error) {
      console.error('Error fetching branches:', error);
    }
  };

  const fetchChargePatterns = async (societyId: string) => {
    try {
      const { data, error } = await supabase
        .from('society_charges')
        .select('charge_patterns')
        .eq('society_id', societyId)
        .single();
      
      if (error && error.code !== 'PGRST116') {
        throw error;
      }
      
      if (data?.charge_patterns && typeof data.charge_patterns === 'object') {
        setChargePatterns(data.charge_patterns as ChargePatterns);
      } else {
        setChargePatterns({});
      }
    } catch (error) {
      console.error('Error fetching charge patterns:', error);
      setChargePatterns({});
    }
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      
      const societyData = {
        name: values.name,
        address: values.address,
        manager_id: values.manager_id || null,
        branch_id: values.branch_id ? parseInt(values.branch_id) : (user?.branchId || null),
        status: 'active'
      };

      let result;
      if (selectedSociety) {
        result = await supabase
          .from('societies')
          .update(societyData)
          .eq('id', selectedSociety.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from('societies')
          .insert([societyData])
          .select()
          .single();
      }

      if (result.error) throw result.error;

      toast.success(selectedSociety ? 'Society updated successfully' : 'Society created successfully');
      form.reset();
      setIsDialogOpen(false);
      setSelectedSociety(null);
      fetchSocieties();
    } catch (error: any) {
      console.error('Error saving society:', error);
      toast.error(error.message || 'Failed to save society');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (society: Society) => {
    setSelectedSociety(society);
    form.reset({
      name: society.name,
      address: society.address,
      manager_id: society.manager_id || '',
      branch_id: society.branch_id?.toString() || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (society: Society) => {
    setSelectedSociety(society);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!selectedSociety) return;

    try {
      setIsLoading(true);
      
      const { error } = await supabase
        .from('societies')
        .delete()
        .eq('id', selectedSociety.id);

      if (error) throw error;

      toast.success('Society deleted successfully');
      setIsDeleteDialogOpen(false);
      setSelectedSociety(null);
      fetchSocieties();
    } catch (error: any) {
      console.error('Error deleting society:', error);
      toast.error(error.message || 'Failed to delete society');
    } finally {
      setIsLoading(false);
    }
  };

  const handleManageCharges = async (society: Society) => {
    setSelectedSociety(society);
    await fetchChargePatterns(society.id);
    setIsChargesDialogOpen(true);
  };

  const filteredSocieties = societies.filter(society =>
    society.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    society.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <PageLayout title="Societies" icon={<Building className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            Manage societies and their configurations.
          </p>
          
          {isAdmin && (
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Society
            </Button>
          )}
        </div>

        <div className="flex items-center space-x-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              type="text"
              placeholder="Search societies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSocieties.map((society) => (
            <Card key={society.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{society.name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {society.address}
                    </p>
                  </div>
                  <Badge variant={society.status === 'active' ? 'default' : 'secondary'}>
                    {society.status}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-3">
                {society.manager && (
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{society.manager.name}</span>
                  </div>
                )}
                
                <div className="flex gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleManageCharges(society)}
                  >
                    <Calculator className="h-3 w-3 mr-1" />
                    Charges
                  </Button>
                  
                  {isAdmin && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(society)}
                      >
                        <Settings className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(society)}
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredSocieties.length === 0 && !isLoading && (
          <div className="text-center py-8">
            <Building className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No societies found</p>
            {isAdmin && (
              <Button className="mt-2" onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Society
              </Button>
            )}
          </div>
        )}

        {/* Create/Edit Society Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {selectedSociety ? 'Edit Society' : 'Add New Society'}
              </DialogTitle>
              <DialogDescription>
                {selectedSociety ? 'Update society information' : 'Create a new society'}
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                
                {isAdmin && (
                  <>
                    <FormField
                      control={form.control}
                      name="branch_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Branch</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a branch" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {branches.map((branch) => (
                                <SelectItem key={branch.id} value={branch.id.toString()}>
                                  {branch.name} - {branch.client_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="manager_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Manager (Optional)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a manager" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="">No Manager</SelectItem>
                              {managers.map((manager) => (
                                <SelectItem key={manager.id} value={manager.id}>
                                  {manager.name} - {manager.email}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}
                
                <DialogFooter>
                  <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Saving...' : selectedSociety ? 'Update' : 'Create'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete Society</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this society? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            
            {selectedSociety && (
              <div className="py-4">
                <p><strong>Name:</strong> {selectedSociety.name}</p>
                <p><strong>Address:</strong> {selectedSociety.address}</p>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={isLoading}>
                {isLoading ? 'Deleting...' : 'Delete Society'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Society Charges Management */}
        {selectedSociety && (
          <>
            <ChargesDialog
              isOpen={isChargesDialogOpen}
              onClose={() => {
                setIsChargesDialogOpen(false);
                setSelectedSociety(null);
              }}
              societyId={selectedSociety.id}
              societyName={selectedSociety.name}
            />
            
            <AddChargeCategoryDialog
              isOpen={isAddChargeDialogOpen}
              onClose={() => setIsAddChargeDialogOpen(false)}
              societyId={selectedSociety.id}
              onSuccess={() => {
                setIsAddChargeDialogOpen(false);
                fetchChargePatterns(selectedSociety.id);
              }}
            />
          </>
        )}
      </div>
    </PageLayout>
  );
};

export default SocietiesPage;
