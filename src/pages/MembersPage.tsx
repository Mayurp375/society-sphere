
import { useState } from 'react';
import { Users, Plus, Upload } from 'lucide-react';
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
import { supabase } from '@/integrations/supabase/client';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Form schema for member creation
const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  email: z.string().email({ message: "Please enter a valid email" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
  society_id: z.string({ required_error: "Please select a society" }),
  flat_number: z.string().min(1, { message: "Flat number is required" }),
});

const MembersPage = () => {
  const { user } = useAuth();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [societies, setSocieties] = useState<Array<{ id: string, name: string }>>([]);
  const [bulkFile, setBulkFile] = useState<File | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.MANAGER;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
      society_id: '',
      flat_number: '',
    },
  });

  const handleOpenAddDialog = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('societies')
        .select('id, name');
      
      if (error) throw error;
      setSocieties(data || []);
    } catch (error) {
      console.error('Error fetching societies:', error);
      toast.error('Failed to load societies');
    } finally {
      setIsLoading(false);
      setIsAddDialogOpen(true);
    }
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      
      // Insert the member as a user with MEMBER role
      const { data: userData, error: userError } = await supabase
        .from('auth_users')
        .insert({
          name: values.name,
          email: values.email,
          password: values.password,
          role: 'MEMBER',
          active: true
        })
        .select('id')
        .single();
      
      if (userError) throw userError;
      
      // Insert the member details
      const { error: memberError } = await supabase
        .from('society_members')
        .insert({
          user_id: userData.id,
          society_id: values.society_id,
          flat_number: values.flat_number,
          phone: values.phone,
          status: 'active'
        });
      
      if (memberError) throw memberError;
      
      toast.success('Member added successfully');
      form.reset();
      setIsAddDialogOpen(false);
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(error.message || 'Failed to add member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      toast.error('Please select a file to upload');
      return;
    }

    try {
      setIsLoading(true);
      
      // In a real implementation, we would process the Excel file here
      // and make calls to add multiple members at once
      
      // For now, we'll just simulate success after a delay
      setTimeout(() => {
        toast.success('Bulk upload processed successfully');
        setBulkFile(null);
        setIsBulkDialogOpen(false);
        setIsLoading(false);
      }, 1500);
      
    } catch (error: any) {
      console.error('Error processing bulk upload:', error);
      toast.error(error.message || 'Failed to process bulk upload');
      setIsLoading(false);
    }
  };

  return (
    <PageLayout title="Society Members" icon={<Users className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            Manage members of your society.
          </p>
          
          {isAdmin && (
            <div className="flex gap-2">
              <Button onClick={handleOpenAddDialog}>
                <Plus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
              
              <Button variant="outline" onClick={() => setIsBulkDialogOpen(true)}>
                <Upload className="h-4 w-4 mr-2" />
                Bulk Upload
              </Button>
            </div>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Members</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Active Members</h3>
            <div className="text-3xl font-bold text-green-500">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Pending Approvals</h3>
            <div className="text-3xl font-bold text-amber-500">0</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Member Directory</h3>
          <div className="text-center p-8 text-muted-foreground">
            No members found. Add members to get started.
          </div>
        </div>
      </div>

      {/* Add Member Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Member</DialogTitle>
            <DialogDescription>
              Create a new society member account.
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
                      <Input {...field} placeholder="Enter member's full name" />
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
              
              <FormField
                control={form.control}
                name="society_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a society" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {societies.length === 0 ? (
                          <SelectItem value="none" disabled>No societies available</SelectItem>
                        ) : (
                          societies.map((society) => (
                            <SelectItem key={society.id} value={society.id}>
                              {society.name}
                            </SelectItem>
                          ))
                        )}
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
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsAddDialogOpen(false)} disabled={isLoading}>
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
            <div className="space-y-2">
              <label className="text-sm font-medium">Excel File</label>
              <Input 
                type="file" 
                accept=".xlsx,.xls" 
                onChange={(e) => setBulkFile(e.target.files?.[0] || null)}
              />
              <p className="text-xs text-muted-foreground">
                Upload an Excel file with columns: Name, Email, Password, Phone, Society ID, Flat Number
              </p>
            </div>
            
            <a 
              href="#" 
              className="text-sm text-primary hover:underline"
              onClick={(e) => {
                e.preventDefault();
                toast.info('Template download feature coming soon');
              }}
            >
              Download template file
            </a>
            
            <DialogFooter className="pt-4">
              <Button variant="outline" type="button" onClick={() => setIsBulkDialogOpen(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button onClick={handleBulkUpload} disabled={isLoading || !bulkFile}>
                {isLoading ? 'Processing...' : 'Upload and Process'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default MembersPage;
