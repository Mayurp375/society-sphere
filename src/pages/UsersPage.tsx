
// @ts-nocheck

import { useState, useEffect } from 'react';
import { UserPlus, Edit2, Trash2, Check, X, Search, Phone } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase, deleteManagerWithValidation } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import PageLayout from '@/components/layout/PageLayout';

interface AuthUser {
  id: string;
  branch_id: number | null;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  created_at: string;
  last_login: string | null;
  phone: string | null; // Added phone property to match database schema
  password: string;
}

interface Branch {
  id: number;
  name: string;
}

const formSchema = z.object({
  email: z.string().email({message: "Please enter a valid email address"}),
  name: z.string().min(2, {message: "Name must be at least 2 characters"}),
  password: z.string().min(1, {message: "Password is required"}),
  role: z.string({required_error: "Please select a role"}),
  branch_id: z.string().optional(),
  active: z.boolean().default(true),
  phone: z.string().optional(),
});

const mapStringToUserRole = (role: string): UserRole => {
  switch (role) {
    case 'SUPER_ADMIN': return UserRole.SUPER_ADMIN;
    case 'ADMIN': return UserRole.ADMIN;
    case 'MANAGER': return UserRole.MANAGER;
    case 'SCT': return UserRole.SCT;
    case 'COMMITTEE': return UserRole.COMMITTEE;
    case 'MEMBER': return UserRole.MEMBER;
    default: return UserRole.MEMBER; // Default fallback
  }
};

const UsersPage = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentAdminBranchId, setCurrentAdminBranchId] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      name: '',
      password: '',
      role: '',
      branch_id: 'none',
      active: true,
      phone: ''
    }
  });

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        if (user && user.role === UserRole.ADMIN) {
          const { data: adminData, error: adminError } = await supabase
            .from('auth_users')
            .select('branch_id')
            .eq('id', user.id)
            .single();
          
          if (adminError) throw adminError;
          
          setCurrentAdminBranchId(adminData.branch_id);
          
          if (adminData.branch_id) {
            form.setValue('branch_id', adminData.branch_id.toString());
          }
        }
        
        const { data: usersData, error: usersError } = await supabase
          .from('auth_users')
          .select('*')
          .order('created_at', { ascending: false });
        
        if (usersError) throw usersError;
        
        const typedUsers: AuthUser[] = (usersData || []).map(user => ({
          ...user,
          role: mapStringToUserRole(user.role)
        }));
        
        setUsers(typedUsers);
        
        const { data: branchesData, error: branchesError } = await supabase
          .from('branches')
          .select('id, name')
          .order('name', { ascending: true });
        
        if (branchesError) throw branchesError;
        setBranches(branchesData || []);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [user, form]);

  const filteredUsers = users.filter(user => {
    const query = searchQuery.toLowerCase();
    return (
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query)
    );
  });

  const handleAddUser = async (data: z.infer<typeof formSchema>) => {
    try {
      let branch_id_value = null;
      
      if ((mapStringToUserRole(user?.role)) === UserRole.ADMIN && data.role === UserRole.MANAGER && currentAdminBranchId) {
        branch_id_value = currentAdminBranchId;
        console.log('Auto-assigning manager to admin branch:', currentAdminBranchId);
      } else if ((mapStringToUserRole(user?.role)) === UserRole.ADMIN && currentAdminBranchId) {
        branch_id_value = currentAdminBranchId;
      } else if (data.branch_id && data.branch_id !== "none") {
        branch_id_value = parseInt(data.branch_id);
      }
      
      // Map the selected role from the form to the correct role value for auth_users
      let assignedRole = data.role;
      
      // If user is being added by a manager, ensure proper role assignment
      if ((mapStringToUserRole(user?.role)) === UserRole.MANAGER) {
        if (!['MEMBER', 'COMMITTEE', 'SCT'].includes(assignedRole)) {
          assignedRole = 'MEMBER';
          toast.info('Managers can only add members, committee members, or SCT users. Role set to MEMBER.');
        }
      }
      
      // If user is being added by an admin, ensure they can't add SUPER_ADMINs
      if ((mapStringToUserRole(user?.role)) === UserRole.ADMIN && assignedRole === UserRole.SUPER_ADMIN) {
        assignedRole = UserRole.ADMIN;
        toast.info('Admins cannot create Super Admin users. Role set to ADMIN.');
      }
      
      console.log('Creating user with data:', {
        email: data.email,
        name: data.name,
        password: data.password,
        role: assignedRole,
        branch_id: branch_id_value,
        active: data.active,
        phone: data.phone || null
      });
      
      // Use the secure edge function to create the user
      const { data: response, error } = await supabase.functions.invoke('secure-auth', {
        body: {
          action: 'create_user',
          email: data.email,
          name: data.name,
          password: data.password,
          role: assignedRole,
          branch_id: branch_id_value,
          phone: data.phone || null
        }
      });
      
      if (error) {
        console.error('API Error creating user:', error);
        throw error;
      }
      
      if (response.error) {
        throw new Error(response.error);
      }
      
      const typedUser: AuthUser = {
        ...response.user,
        role: mapStringToUserRole(response.user.role)
      };
      
      setUsers(prev => [typedUser, ...prev]);
      setIsAddDialogOpen(false);
      form.reset();
      toast.success('User added successfully');
    } catch (error: any) {
      console.error('Error adding user:', error);
      toast.error(error.message || 'Failed to add user');
    }
  };

  const handleEditUser = async (data: z.infer<typeof formSchema>) => {
    if (!currentUser) return;
    
    try {
      let branch_id_value = null;
      
      if (mapStringToUserRole(user?.role) === UserRole.ADMIN && 
          data.role === UserRole.MANAGER && 
          currentAdminBranchId) {
        branch_id_value = currentAdminBranchId;
      } else if (mapStringToUserRole(user?.role) === UserRole.ADMIN && 
          currentUser.role !== UserRole.SUPER_ADMIN && 
          currentAdminBranchId) {
        branch_id_value = currentAdminBranchId;
      } else if (data.branch_id && data.branch_id !== "none") {
        branch_id_value = parseInt(data.branch_id);
      }
      
      // Map the selected role from the form to the correct role value for auth_users
      let assignedRole = data.role;
      
      // If user is being edited by a manager, ensure proper role assignment
      if (mapStringToUserRole(user?.role) === UserRole.MANAGER) {
        // Managers can only assign MEMBER, COMMITTEE, or SCT roles
        if (!['MEMBER', 'COMMITTEE', 'SCT'].includes(assignedRole)) {
          assignedRole = 'MEMBER'; // Default to member if invalid role selected
          toast.info('Managers can only assign member, committee member, or SCT roles. Role set to MEMBER.');
        }
      }
      
      // If user is being edited by an admin, ensure they can't assign SUPER_ADMIN role
      if (mapStringToUserRole(user?.role) === UserRole.ADMIN && assignedRole === UserRole.SUPER_ADMIN) {
        assignedRole = UserRole.ADMIN; // Downgrade to admin if admin tries to assign super admin role
        toast.info('Admins cannot assign Super Admin role. Role set to ADMIN.');
      }
      
      // Prevent downgrading a SUPER_ADMIN unless you're a SUPER_ADMIN yourself
      if (currentUser.role === UserRole.SUPER_ADMIN && 
          mapStringToUserRole(user?.role) !== UserRole.SUPER_ADMIN && 
          assignedRole !== UserRole.SUPER_ADMIN) {
        assignedRole = UserRole.SUPER_ADMIN.toString; // Keep as super admin
        toast.info('You cannot change the role of a Super Admin user.');
      }
      
      const updates: any = {
        email: data.email,
        name: data.name,
        role: assignedRole,
        branch_id: branch_id_value,
        active: data.active,
        phone: data.phone || null
      };
      
      // Use direct database update for non-password fields
      const { data: updatedUser, error } = await supabase
        .from('auth_users')
        .update(updates)
        .eq('id', currentUser.id)
        .select()
        .single();
      
      if (error) throw error;
      
      const typedUser: AuthUser = {
        ...updatedUser,
        role: mapStringToUserRole(updatedUser.role)
      };
      
      setUsers(prev => prev.map(u => u.id === currentUser.id ? typedUser : u));
      setIsEditDialogOpen(false);
      setCurrentUser(null);
      toast.success('User updated successfully');
    } catch (error: any) {
      console.error('Error updating user:', error);
      toast.error(error.message || 'Failed to update user');
    }
  };

  const openEditDialog = (user: AuthUser) => {
    setCurrentUser(user);
    form.reset({
      email: user.email,
      name: user.name,
      password: '',
      role: user.role,
      branch_id: user.branch_id === null ? 'none' : user.branch_id.toString(),
      active: user.active,
      phone: user.phone || ''
    });
    setIsEditDialogOpen(true);
  };

  const confirmDeleteUser = (user: AuthUser) => {
    setCurrentUser(user);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteUser = async () => {
    if (!currentUser) return;
    
    try {
      const { error } = await deleteManagerWithValidation(currentUser.id);
      
      if (error) throw error;
      
      setUsers(prev => prev.filter(u => u.id !== currentUser.id));
      setIsDeleteDialogOpen(false);
      setCurrentUser(null);
      toast.success('User deleted successfully');
    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast.error(error.message || 'Failed to delete user');
    }
  };

  const toggleUserStatus = async (user: AuthUser) => {
    try {
      const { data, error } = await supabase
        .from('auth_users')
        .update({ active: !user.active })
        .eq('id', user.id)
        .select()
        .single();
      
      if (error) throw error;
      
      const typedUser: AuthUser = {
        ...data,
        role: mapStringToUserRole(data.role)
      };
      
      setUsers(prev => prev.map(u => u.id === user.id ? typedUser : u));
      toast.success(`User ${data.active ? 'activated' : 'deactivated'} successfully`);
    } catch (error: any) {
      console.error('Error toggling user status:', error);
      toast.error(error.message || 'Failed to update user status');
    }
  };

  const getBranchName = (branchId: number | null) => {
    if (!branchId) return 'N/A';
    const branch = branches.find(b => b.id === branchId);
    return branch ? branch.name : 'Unknown';
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString();
  };

  const formatRole = (role: UserRole) => {
    return role.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <PageLayout title="User Management" icon={<UserPlus className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <Button onClick={() => {
            const defaultBranchId = mapStringToUserRole(user?.role) === UserRole.ADMIN && currentAdminBranchId 
              ? currentAdminBranchId.toString() 
              : 'none';
              
            form.reset({
              email: '',
              name: '',
              password: '',
              role: '',
              branch_id: defaultBranchId,
              active: true,
              phone: ''
            });
            setIsAddDialogOpen(true);
          }}>
            <UserPlus className="h-4 w-4 mr-2" />
            Add User
          </Button>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
          </div>
        ) : (
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                      No users found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.phone || 'N/A'}</TableCell>
                      <TableCell>{formatRole(user.role)}</TableCell>
                      <TableCell>{getBranchName(user.branch_id)}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          user.active 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {user.active ? 'Active' : 'Inactive'}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{formatDate(user.created_at)}</TableCell>
                      <TableCell className="text-sm">{formatDate(user.last_login)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleUserStatus(user)}
                            title={user.active ? 'Deactivate user' : 'Activate user'}
                          >
                            {user.active ? 
                              <X className="h-4 w-4 text-red-500" /> : 
                              <Check className="h-4 w-4 text-green-500" />
                            }
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(user)}
                            title="Edit user"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => confirmDeleteUser(user)}
                            title="Delete user"
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
            <DialogDescription>
              Create a new user account with branch access.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAddUser)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="user@example.com" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="John Doe" />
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
                      <Input {...field} placeholder="+91 1234567890" />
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
                      <Input type="password" {...field} placeholder="••••••••" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>User Role</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {mapStringToUserRole(user?.role) === UserRole.SUPER_ADMIN && (
                          <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                        )}
                        {(mapStringToUserRole(user?.role) === UserRole.SUPER_ADMIN || mapStringToUserRole(user?.role) === UserRole.ADMIN) && (
                          <SelectItem value="ADMIN">Admin</SelectItem>
                        )}
                        <SelectItem value="MANAGER">Manager</SelectItem>
                        <SelectItem value="SCT">SCT</SelectItem>
                        <SelectItem value="COMMITTEE">Committee Member</SelectItem>
                        <SelectItem value="MEMBER">Member</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="branch_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Branch</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value?.toString() || "none"}
                      disabled={mapStringToUserRole(user?.role) === UserRole.ADMIN}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={mapStringToUserRole(user?.role) === UserRole.ADMIN ? "Using your branch" : "Select a branch (optional for Super Admin)"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {mapStringToUserRole(user?.role) === UserRole.SUPER_ADMIN && (
                          <SelectItem value="none">No branch (Super Admin)</SelectItem>
                        )}
                        {branches
                          .filter((branch) => branch.id && branch.id.toString().trim() !== '')
                          .map((branch) => (
                            <SelectItem key={branch.id} value={branch.id.toString()}>
                              {branch.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    {mapStringToUserRole(user?.role) === UserRole.ADMIN && currentAdminBranchId && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {form.watch('role') === 'MANAGER' 
                          ? 'Managers will be automatically assigned to your branch: ' 
                          : 'New users will be assigned to your branch: '
                        }
                        {getBranchName(currentAdminBranchId)}
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="active"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-normal">Active Account</FormLabel>
                  </FormItem>
                )}
              />
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create User</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user account information.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleEditUser)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="user@example.com" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="John Doe" />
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
                      <Input {...field} placeholder="+91 1234567890" />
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
                    <FormLabel>Password (leave blank to keep current)</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} placeholder="••••••••" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>User Role</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {mapStringToUserRole(user?.role) === UserRole.SUPER_ADMIN && (
                          <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                        )}
                        {[UserRole.SUPER_ADMIN,UserRole.ADMIN].includes(user?.role)  && (
                          <SelectItem value="ADMIN">Admin</SelectItem>
                        )}
                        <SelectItem value="MANAGER">Manager</SelectItem>
                        <SelectItem value="SCT">SCT</SelectItem>
                        <SelectItem value="COMMITTEE">Committee Member</SelectItem>
                        <SelectItem value="MEMBER">Member</SelectItem>
                      </SelectContent>
                    </Select>
                    {(mapStringToUserRole(user?.role)) === UserRole.ADMIN && form.watch('role') === 'MANAGER' && currentAdminBranchId && (
                      <p className="text-sm text-muted-foreground mt-1">
                        Managers must be assigned to your branch: {getBranchName(currentAdminBranchId)}
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="branch_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Branch</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value?.toString() || "none"}
                      disabled={(mapStringToUserRole(user?.role)) === UserRole.ADMIN && (currentmapStringToUserRole(user?.role) !== UserRole.SUPER_ADMIN || form.watch('role') === 'MANAGER')}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={
                            (mapStringToUserRole(user?.role) === UserRole.ADMIN && currentmapStringToUserRole(user?.role) !== UserRole.SUPER_ADMIN) || 
                            (mapStringToUserRole(user?.role) === UserRole.ADMIN && form.watch('role') === 'MANAGER')
                              ? "Using your branch" 
                              : "Select a branch (optional for Super Admin)"
                          } />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(mapStringToUserRole(user?.role)) === UserRole.SUPER_ADMIN && (
                          <SelectItem value="none">No branch (Super Admin)</SelectItem>
                        )}
                        {branches
                          .filter((branch) => branch.id && branch.id.toString().trim() !== '')
                          .map((branch) => (
                            <SelectItem key={branch.id} value={branch.id.toString()}>
                              {branch.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    {(mapStringToUserRole(user?.role)) === UserRole.ADMIN && currentmapStringToUserRole(user?.role) !== UserRole.SUPER_ADMIN && currentAdminBranchId && (
                      <p className="text-sm text-muted-foreground mt-1">
                        Users will be assigned to your branch: {getBranchName(currentAdminBranchId)}
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="active"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-normal">Active Account</FormLabel>
                  </FormItem>
                )}
              />
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Update User</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the user account for {currentUser?.name}. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageLayout>
  );
};

export default UsersPage;
