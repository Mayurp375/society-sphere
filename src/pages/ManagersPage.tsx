import { useState, useEffect } from 'react';
import { UserCog, Plus, User, Info, Edit, Trash } from 'lucide-react';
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
import { supabase, getBranchUsers } from '@/integrations/supabase/client';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ManagerDetailDialog from '@/components/managers/ManagerDetailDialog';

// Form schema for manager creation
const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  email: z.string().email({ message: "Please enter a valid email" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
});

const ManagersPage = () => {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isInfoDialogOpen, setIsInfoDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [managers, setManagers] = useState<any[]>([]);
  const [selectedManager, setSelectedManager] = useState<any | null>(null);
  const [managerSocieties, setManagerSocieties] = useState<any[]>([]);
  const [adminBranchId, setAdminBranchId] = useState<number | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN;
  const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
    },
  });

  const editForm = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
    },
  });

  useEffect(() => {
    const fetchAdminBranch = async () => {
      if (user) {
        try {
          if (user.role === UserRole.ADMIN) {
            const { data, error } = await supabase
              .from('auth_users')
              .select('branch_id')
              .eq('id', user.id)
              .single();
            
            if (error) throw error;
            setAdminBranchId(data.branch_id);
          } else if (user.role === UserRole.SUPER_ADMIN) {
            setAdminBranchId(user.branchId);
          } else if (user.branchId) {
            setAdminBranchId(user.branchId);
          }
        } catch (error) {
          console.error('Error fetching branch information:', error);
        }
      }
    };

    fetchAdminBranch();
  }, [user]);

  const fetchManagers = async () => {
    try {
      setIsLoading(true);
      
      if (isSuperAdmin && !adminBranchId) {
        const { data, error } = await supabase
          .from('auth_users')
          .select('*')
          .eq('role', 'MANAGER');
        
        if (error) throw error;
        setManagers(data || []);
      } else if (adminBranchId) {
        const { data, error } = await getBranchUsers(adminBranchId);
        
        if (error) throw error;
        
        const branchManagers = data?.filter(user => user.role === 'MANAGER') || [];
        console.log(`Found ${branchManagers.length} managers for branch ID: ${adminBranchId}`);
        setManagers(branchManagers);
      } else {
        console.warn('No branch ID available for filtering managers');
        setManagers([]);
      }
    } catch (error: any) {
      console.error('Error fetching managers:', error);
      toast.error('Failed to fetch managers');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchManagerSocieties = async (managerId: string) => {
    try {
      let query = supabase
        .from('societies')
        .select('*')
        .eq('manager_id', managerId);
      
      if (adminBranchId && (!isSuperAdmin || (isSuperAdmin && adminBranchId))) {
        query = query.eq('branch_id', adminBranchId);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      setManagerSocieties(data || []);
    } catch (error: any) {
      console.error('Error fetching manager societies:', error);
      toast.error('Failed to fetch societies for this manager');
    }
  };

  useEffect(() => {
    if (adminBranchId !== undefined) {
      fetchManagers();
    }
  }, [adminBranchId]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      
      if (!adminBranchId && !isSuperAdmin) {
        toast.error('No branch assigned. Cannot create manager.');
        return;
      }
      
      const { error } = await supabase
        .from('auth_users')
        .insert({
          name: values.name,
          email: values.email,
          password: values.password,
          phone: values.phone,
          role: 'MANAGER',
          branch_id: adminBranchId,
          active: true
        });
      
      if (error) throw error;
      
      toast.success('Manager added successfully');
      form.reset();
      setIsDialogOpen(false);
      fetchManagers();
    } catch (error: any) {
      console.error('Error adding manager:', error);
      toast.error(error.message || 'Failed to add manager');
    } finally {
      setIsLoading(false);
    }
  };

  const onEditSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!selectedManager) return;
    
    try {
      setIsLoading(true);
      
      const { error } = await supabase
        .from('auth_users')
        .update({
          name: values.name,
          email: values.email,
          password: values.password,
          phone: values.phone,
        })
        .eq('id', selectedManager.id);
      
      if (error) throw error;
      
      toast.success('Manager updated successfully');
      editForm.reset();
      setIsEditDialogOpen(false);
      fetchManagers();
    } catch (error: any) {
      console.error('Error updating manager:', error);
      toast.error(error.message || 'Failed to update manager');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (manager: any) => {
    setSelectedManager(manager);
    editForm.reset({
      name: manager.name,
      email: manager.email,
      password: '',
      phone: manager.phone || '',
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (manager: any) => {
    setSelectedManager(manager);
    setIsDeleteDialogOpen(true);
  };

  const handleInfo = async (manager: any) => {
    setSelectedManager(manager);
    await fetchManagerSocieties(manager.id);
    setIsInfoDialogOpen(true);
  };

  const handleRowClick = (manager: any) => {
    setSelectedManager(manager);
    setIsDetailDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!selectedManager) return;
    
    try {
      setIsLoading(true);
      
      const { error } = await supabase
        .from('auth_users')
        .delete()
        .eq('id', selectedManager.id);
      
      if (error) throw error;
      
      toast.success('Manager deleted successfully');
      setIsDeleteDialogOpen(false);
      fetchManagers();
    } catch (error: any) {
      console.error('Error deleting manager:', error);
      toast.error(error.message || 'Failed to delete manager');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageLayout title="Managers" icon={<UserCog className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            {adminBranchId 
              ? `Manage managers for your branch`
              : isSuperAdmin 
                ? 'Manage all managers across all branches' 
                : 'Manage managers'}
          </p>
          
          {(isAdmin || isSuperAdmin) && (
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Manager
            </Button>
          )}
        </div>
        
        {/* If super admin without branch filter, show a message */}
        {isSuperAdmin && !adminBranchId && (
          <div className="bg-amber-50 border border-amber-200 rounded-md p-4 text-amber-800">
            <p className="text-sm">
              You are viewing all managers across all branches. To filter by branch, please select a branch.
            </p>
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Managers</h3>
            <div className="text-3xl font-bold text-primary">{managers.length}</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Active Managers</h3>
            <div className="text-3xl font-bold text-green-500">{managers.filter(m => m.active).length}</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Pending Approvals</h3>
            <div className="text-3xl font-bold text-amber-500">{managers.filter(m => !m.active).length}</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Manager Directory</h3>
          {isLoading ? (
            <div className="text-center p-8">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mx-auto"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading managers...</p>
            </div>
          ) : managers.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              {adminBranchId 
                ? 'No managers found for this branch. Add a manager to get started.'
                : 'No managers found. Add a manager to get started.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Name</th>
                    <th className="text-left py-2 font-medium">Email</th>
                    <th className="text-left py-2 font-medium">Status</th>
                    <th className="text-left py-2 font-medium">Last Login</th>
                    {isAdmin && <th className="text-left py-2 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {managers.map((manager) => (
                    <tr 
                      key={manager.id} 
                      className="border-b last:border-0 hover:bg-muted/50 cursor-pointer" 
                      onClick={() => handleRowClick(manager)}
                    >
                      <td className="py-3 flex items-center">
                        <User className="h-4 w-4 mr-2 text-muted-foreground" />
                        {manager.name}
                      </td>
                      <td className="py-3">{manager.email}</td>
                      <td className="py-3">
                        <span className={`inline-block px-2 py-1 rounded-full text-xs ${
                          manager.active 
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {manager.active ? 'Active' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3">{manager.last_login ? new Date(manager.last_login).toLocaleDateString() : 'Never'}</td>
                      {isAdmin && (
                        <td className="py-3" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm">
                                Manage
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEdit(manager)}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDelete(manager)}>
                                <Trash className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleInfo(manager)}>
                                <Info className="mr-2 h-4 w-4" />
                                Info
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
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

      <ManagerDetailDialog
        isOpen={isDetailDialogOpen}
        onClose={() => setIsDetailDialogOpen(false)}
        manager={selectedManager}
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Manager</DialogTitle>
            <DialogDescription>
              Create a new manager account with MANAGER role privileges.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter manager's full name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter email address" type="email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter password" type="password" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter phone number" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {adminBranchId && (
                <div className="text-sm text-muted-foreground mb-2">
                  This manager will be assigned to your branch.
                </div>
              )}
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Adding...' : 'Add Manager'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Manager</DialogTitle>
            <DialogDescription>
              Update manager information.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4 py-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter manager's full name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter email address" type="email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Leave blank to keep current password" type="password" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter phone number" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {selectedManager && selectedManager.branch_id && (
                <div className="text-sm text-muted-foreground mb-2">
                  Branch assignment cannot be changed after creation.
                </div>
              )}
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsEditDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Updating...' : 'Update Manager'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Manager</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this manager? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            {selectedManager && (
              <div className="mb-4">
                <p><strong>Name:</strong> {selectedManager.name}</p>
                <p><strong>Email:</strong> {selectedManager.email}</p>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={isLoading}>
                {isLoading ? 'Deleting...' : 'Delete Manager'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Info Dialog for Manager Societies */}
      <Dialog open={isInfoDialogOpen} onOpenChange={setIsInfoDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Manager Societies</DialogTitle>
            <DialogDescription>
              Societies assigned to this manager.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedManager && (
              <div className="mb-4">
                <p><strong>Name:</strong> {selectedManager.name}</p>
                <p><strong>Email:</strong> {selectedManager.email}</p>
              </div>
            )}
            {managerSocieties.length === 0 ? (
              <div className="text-muted-foreground">No societies assigned.</div>
            ) : (
              <ul className="list-disc pl-5">
                {managerSocieties.map((soc) => (
                  <li key={soc.id}>
                    <span className="font-medium">{soc.name}</span>
                    {soc.address && (
                      <span className="text-xs text-muted-foreground ml-2">{soc.address}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsInfoDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default ManagersPage;
