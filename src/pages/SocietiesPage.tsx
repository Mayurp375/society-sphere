
import { useState, useEffect } from 'react';
import { Building, Plus, Edit, Trash } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import PageLayout from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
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
import { supabase, getSocietiesTable } from '@/integrations/supabase/client';
import { Society } from '@/lib/database.types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Form schema for society creation
const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  address: z.string().min(5, { message: "Address must be at least 5 characters" }),
  manager_id: z.string().nullable(),
  branch_id: z.number().nullable(),
});

const SocietiesPage = () => {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [managers, setManagers] = useState<{ id: string; name: string }[]>([]);

  const isAdmin = user?.role === UserRole.ADMIN;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      address: '',
      manager_id: null,
      branch_id: user?.branchId || null,
    },
  });

  const fetchSocieties = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await getSocietiesTable()
        .select('*');
      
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
      const { data, error } = await supabase
        .from('auth_users')
        .select('id, name')
        .eq('role', 'MANAGER')
        .eq('active', true);
      
      if (error) throw error;
      
      setManagers(data || []);
    } catch (error: any) {
      console.error('Error fetching managers:', error);
    }
  };

  useEffect(() => {
    fetchSocieties();
    if (isAdmin) {
      fetchManagers();
    }
  }, [isAdmin]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      
      const { error } = await getSocietiesTable()
        .insert({
          name: values.name,
          address: values.address,
          manager_id: values.manager_id,
          branch_id: values.branch_id,
        });
      
      if (error) throw error;
      
      toast.success('Society added successfully');
      form.reset();
      setIsDialogOpen(false);
      fetchSocieties();
    } catch (error: any) {
      console.error('Error adding society:', error);
      toast.error(error.message || 'Failed to add society');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageLayout title="Societies" icon={<Building className="h-6 w-6" />}>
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
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Pending Approval</h3>
            <div className="text-3xl font-bold text-amber-500">{societies.filter(s => s.status === 'pending').length}</div>
          </div>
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
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                              <Trash className="h-4 w-4" />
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
      </div>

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
    </PageLayout>
  );
};

export default SocietiesPage;
