
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { generateSecurePassword } from '@/utils/passwordSecurity';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { UserRole } from '@/lib/types';

const userFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().min(10, 'Please enter a valid phone number'),
  role: z.enum(['MEMBER', 'ADMIN', 'MANAGER', 'SCT_MEMBER', 'COMMITTEE_MEMBER', 'REGULAR_MEMBER']),
  society_id: z.string().min(1, 'Please select a society'),
  flat_number: z.string().min(1, 'Flat number is required'),
  wing_building_no: z.string().min(1, 'Wing/Building is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type UserFormValues = z.infer<typeof userFormSchema>;

interface AddUserDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onUserAdded?: () => void;
}

const AddUserDialog = ({ isOpen, onClose, onUserAdded }: AddUserDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      role: 'MEMBER',
      society_id: '',
      flat_number: '',
      wing_building_no: '',
      password: generateSecurePassword(), // Generated secure password
    }
  });

  const { data: userData } = useQuery({
    queryKey: ['user-info-for-dialog'],
    queryFn: async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) return null;
      
      const { data, error } = await supabase
        .from('auth_users')
        .select('*')
        .eq('id', sessionData.session.user.id)
        .single();

      if (error) throw error;
      return data;
    },
  });

  const { data: societies, isLoading: loadingSocieties } = useQuery({
    queryKey: ['societies-for-user-dialog', userData?.branch_id],
    queryFn: async () => {
      let query = supabase.from('societies').select('*');
      
      // Filter societies by branch_id if the user has one
      if (userData?.branch_id) {
        query = query.eq('branch_id', userData.branch_id);
      }
      
      const { data, error } = await query.order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!userData,
  });

  const onSubmit = async (values: UserFormValues) => {
    try {
      setIsLoading(true);
      
      // 1. Create auth user using secure endpoint
      const { data: authResponse, error: authError } = await supabase.functions.invoke('secure-auth', {
        body: {
          action: 'create_user',
          name: values.name,
          email: values.email,
          phone: values.phone,
          password: values.password,
          role: values.role,
          branch_id: userData?.branch_id || null
        }
      });
      
      if (authError || !authResponse?.user) {
        throw new Error(authError?.message || 'Failed to create user account');
      }
      
      const authUserId = authResponse.user.id;
      
      // 2. Create society member
      const { error: memberError } = await supabase
        .from('society_members')
        .insert([{
          auth_user_id: authUserId,
          society_id: values.society_id,
          flat_number: values.flat_number,
          wing_building_no: values.wing_building_no,
          flat_owner_name: values.name,
          phone: values.phone,
          email: values.email,
          member_type: 'owner',
          status: 'active'
        }]);
        
      if (memberError) throw memberError;
      
      toast.success('User added successfully');
      form.reset();
      onClose();
      if (onUserAdded) onUserAdded();
    } catch (error: any) {
      console.error('Error adding user:', error);
      toast.error(error.message || 'Failed to add user');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New User</DialogTitle>
          <DialogDescription>
            Create a new user with society member access
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Enter email" {...field} />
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
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter phone number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="MEMBER">Member</SelectItem>
                      <SelectItem value="SCT_MEMBER">SCT Member</SelectItem>
                      <SelectItem value="COMMITTEE_MEMBER">Committee Member</SelectItem>
                      <SelectItem value="REGULAR_MEMBER">Regular Member</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                      <SelectItem value="MANAGER">Manager</SelectItem>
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
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select society" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {loadingSocieties ? (
                        <SelectItem value="loading" disabled>
                          Loading...
                        </SelectItem>
                      ) : societies
                          ?.filter((society) => society.id && society.id.trim() !== '')
                          .map((society) => (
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
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="wing_building_no"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Wing/Building</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter wing/building" {...field} />
                    </FormControl>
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
                      <Input placeholder="Enter flat number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input 
                      type="password" 
                      placeholder="Enter secure password" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose} 
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Adding...' : 'Add User'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AddUserDialog;
