
import { useState, useEffect } from 'react';
import { Users, Plus, UploadCloud, User } from 'lucide-react';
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
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Society } from '@/lib/database.types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Form schema for member creation
const formSchema = z.object({
  user_id: z.string().nonempty({ message: "Member is required" }),
  society_id: z.string().nonempty({ message: "Society is required" }),
  flat_number: z.string().min(1, { message: "Flat number is required" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
});

const MembersPage = () => {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [societies, setSocieties] = useState<{ id: string; name: string }[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);

  const isAdmin = user?.role === UserRole.ADMIN;
  const isAdminOrManager = [UserRole.ADMIN, UserRole.MANAGER].includes(user?.role as UserRole);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      user_id: '',
      society_id: '',
      flat_number: '',
      phone: '',
    },
  });

  const fetchMembers = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('society_members')
        .select(`
          *,
          user:user_id(id, name, email),
          society:society_id(id, name)
        `);
      
      if (error) throw error;
      
      setMembers(data || []);
    } catch (error: any) {
      console.error('Error fetching members:', error);
      toast.error('Failed to fetch members');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSocieties = async () => {
    try {
      const { data, error } = await supabase
        .from('societies')
        .select('id, name')
        .eq('status', 'active');
      
      if (error) throw error;
      
      setSocieties(data || []);
    } catch (error: any) {
      console.error('Error fetching societies:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('auth_users')
        .select('id, name')
        .eq('role', 'MEMBER')
        .eq('active', true);
      
      if (error) throw error;
      
      setUsers(data || []);
    } catch (error: any) {
      console.error('Error fetching users:', error);
    }
  };

  useEffect(() => {
    fetchMembers();
    if (isAdminOrManager) {
      fetchSocieties();
      fetchUsers();
    }
  }, [isAdminOrManager]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      
      const { error } = await supabase
        .from('society_members')
        .insert({
          user_id: values.user_id,
          society_id: values.society_id,
          flat_number: values.flat_number,
          phone: values.phone
        });
      
      if (error) throw error;
      
      toast.success('Member added successfully');
      form.reset();
      setIsDialogOpen(false);
      fetchMembers();
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(error.message || 'Failed to add member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Add bulk upload processing logic here
    toast.info('Bulk upload feature is under development');
    setIsBulkDialogOpen(false);
  };

  return (
    <PageLayout title="Members" icon={<Users className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            Manage society members and their information.
          </p>
          
          {isAdminOrManager && (
            <div className="flex space-x-2">
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
              
              {isAdmin && (
                <Button variant="outline" onClick={() => setIsBulkDialogOpen(true)}>
                  <UploadCloud className="h-4 w-4 mr-2" />
                  Bulk Upload
                </Button>
              )}
            </div>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Members</h3>
            <div className="text-3xl font-bold text-primary">{members.length}</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Active Members</h3>
            <div className="text-3xl font-bold text-green-500">{members.filter(m => m.status === 'active').length}</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Societies</h3>
            <div className="text-3xl font-bold text-blue-500">{societies.length}</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Member Directory</h3>
          {members.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No members found. {isAdminOrManager ? 'Add members to get started.' : 'Contact your administrator for more information.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Member</th>
                    <th className="text-left py-2 font-medium">Society</th>
                    <th className="text-left py-2 font-medium">Flat Number</th>
                    <th className="text-left py-2 font-medium">Phone</th>
                    <th className="text-left py-2 font-medium">Status</th>
                    {isAdminOrManager && <th className="text-left py-2 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => (
                    <tr key={member.id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-3 flex items-center">
                        <User className="h-4 w-4 mr-2 text-muted-foreground" />
                        {member.user?.name || 'Unknown User'}
                      </td>
                      <td className="py-3">{member.society?.name || 'Unknown Society'}</td>
                      <td className="py-3">{member.flat_number}</td>
                      <td className="py-3">{member.phone}</td>
                      <td className="py-3">
                        <span className={`inline-block px-2 py-1 rounded-full text-xs ${
                          member.status === 'active' 
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {member.status}
                        </span>
                      </td>
                      {isAdminOrManager && (
                        <td className="py-3">
                          <Button variant="outline" size="sm">
                            Manage
                          </Button>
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

      {/* Add Member Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Member</DialogTitle>
            <DialogDescription>
              Add a new member to a society.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="user_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Member</FormLabel>
                    <Select 
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a member" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.name}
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
                name="society_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society</FormLabel>
                    <Select 
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a society" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {societies.map((society) => (
                          <SelectItem key={society.id} value={society.id}>
                            {society.name}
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
                name="flat_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Number</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter flat number" />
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
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Adding...' : 'Add Member'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Bulk Upload Dialog */}
      <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Bulk Upload Members</DialogTitle>
            <DialogDescription>
              Upload an Excel file with member details to add multiple members at once.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="border-2 border-dashed rounded-lg p-6 text-center">
              <UploadCloud className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <div className="text-sm text-muted-foreground mb-2">
                Drag and drop an Excel file or click to browse
              </div>
              <Input 
                type="file" 
                className="hidden" 
                id="excel-upload" 
                accept=".xlsx,.xls,.csv"
                onChange={handleBulkUpload}
              />
              <Button 
                variant="outline" 
                onClick={() => document.getElementById('excel-upload')?.click()}
              >
                Browse Files
              </Button>
            </div>
            
            <div className="text-xs text-muted-foreground">
              <p className="font-medium mb-1">Expected format:</p>
              <p>1. Excel file (.xlsx, .xls) or CSV (.csv)</p>
              <p>2. Columns: Name, Email, Flat Number, Phone, Society Name</p>
              <p>3. Maximum 100 records per upload</p>
            </div>
            
            <DialogFooter className="pt-4">
              <Button variant="outline" onClick={() => setIsBulkDialogOpen(false)}>
                Cancel
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default MembersPage;
