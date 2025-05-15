
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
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
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase, registerMemberAsUser } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { SocietyMember } from '@/lib/database.types';

const formSchema = z.object({
  flat_number: z.string().min(1, { message: "Flat number is required" }),
  wing_building_no: z.string().optional(),
  phone: z.string().min(10, { message: "Valid phone number is required" }),
  email: z.string().email({ message: "Valid email is required" }).optional(),
  flat_owner_name: z.string().optional(),
  tenant_name: z.string().optional(),
  owner_contact: z.string().optional(),
  tenant_contact: z.string().optional(),
  flat_type: z.string().optional(),
  flat_area_sqft: z.coerce.number().optional(),
  member_type: z.string().default('owner'),
  has_share_certificate: z.boolean().default(false),
  has_pet: z.boolean().default(false),
  has_maid: z.boolean().default(false),
  stilt: z.boolean().default(false),
  four_wheelers: z.coerce.number().default(0),
  two_wheelers: z.coerce.number().default(0),
  maintenance_charge: z.coerce.number().default(0),
  parking_charges: z.coerce.number().default(0),
  outstanding: z.coerce.number().default(0),
  remarks: z.string().optional(),
  status: z.string().default('active'),
});

export interface CreateMemberDialogProps {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  societyId: string;
  onSuccess: () => void;
}

const CreateMemberDialog: React.FC<CreateMemberDialogProps> = ({
  isOpen,
  setIsOpen,
  societyId,
  onSuccess,
}) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      flat_number: '',
      wing_building_no: '',
      phone: '',
      email: '',
      flat_owner_name: '',
      tenant_name: '',
      owner_contact: '',
      tenant_contact: '',
      flat_type: '',
      flat_area_sqft: 0,
      member_type: 'owner',
      has_share_certificate: false,
      has_pet: false,
      has_maid: false,
      stilt: false,
      four_wheelers: 0,
      two_wheelers: 0,
      maintenance_charge: 0,
      parking_charges: 0,
      outstanding: 0,
      remarks: '',
      status: 'active',
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!societyId || !user) return;
    
    try {
      setIsLoading(true);
      
      // Create an auth user first if email is provided
      let authUserId = null;
      
      if (values.email) {
        const { data: societyData, error: societyError } = await supabase
          .from('societies')
          .select('branch_id')
          .eq('id', societyId)
          .single();
        
        if (societyError) throw societyError;
        
        // Determine the role based on member_type
        let userRole = 'MEMBER';
        if (values.member_type === 'committee') {
          userRole = 'COMMITTEE';
        } else if (values.member_type === 'sct') {
          userRole = 'SCT';
        }
        
        // Check if user exists
        const { data: existingUser, error: existingUserError } = await supabase
          .from('auth_users')
          .select('id')
          .ilike('email', values.email.trim().toLowerCase())
          .single();
          
        if (!existingUserError && existingUser) {
          // User exists, use their ID
          authUserId = existingUser.id;
          console.log("Using existing auth user:", authUserId);
        } else {
          // Create new auth user
          const { data: newUser, error: newUserError } = await supabase
            .from('auth_users')
            .insert({
              email: values.email.trim().toLowerCase(),
              name: values.flat_owner_name || values.tenant_name || `Member ${values.flat_number}`,
              password: 'Pass@123', // Default password
              role: userRole,
              branch_id: societyData.branch_id,
              active: true
            })
            .select()
            .single();
            
          if (newUserError) throw newUserError;
          authUserId = newUser.id;
          console.log("Created new auth user:", authUserId);
        }
      }
      
      // Now create the society member
      const memberData: Omit<SocietyMember, 'id' | 'created_at'> = {
        society_id: societyId,
        flat_number: values.flat_number,
        wing_building_no: values.wing_building_no || null,
        phone: values.phone,
        email: values.email ? values.email.trim().toLowerCase() : null,
        flat_owner_name: values.flat_owner_name || null,
        tenant_name: values.tenant_name || null,
        owner_contact: values.owner_contact || null,
        tenant_contact: values.tenant_contact || null,
        flat_type: values.flat_type || null,
        flat_area_sqft: values.flat_area_sqft || null,
        member_type: values.member_type,
        has_share_certificate: values.has_share_certificate,
        has_pet: values.has_pet,
        has_maid: values.has_maid,
        stilt: values.stilt,
        four_wheelers: values.four_wheelers,
        two_wheelers: values.two_wheelers,
        maintenance_charge: values.maintenance_charge,
        parking_charges: values.parking_charges,
        outstanding: values.outstanding,
        remarks: values.remarks || null,
        status: values.status,
        auth_user_id: authUserId,
        user_id: null
      };
      
      const { data: newMember, error: memberError } = await supabase
        .from('society_members')
        .insert(memberData)
        .select()
        .single();
      
      if (memberError) throw memberError;
      
      if (values.email) {
        if (authUserId) {
          toast.success('Member created with login access! Default password: Pass@123');
        } else {
          toast.warning('Member created but login account could not be created');
        }
      } else {
        toast.success('Member added successfully');
      }
      
      form.reset();
      setIsOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error creating member:', error);
      toast.error('Failed to create member');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-md sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add New Member</DialogTitle>
          <DialogDescription>
            Enter the details of the society member below.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="flat_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Number *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="A-101" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="wing_building_no"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Wing/Building</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="A" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="9876543210" />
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
                    <FormLabel>Email (for login access)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="member@example.com" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="flat_owner_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Owner Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="John Doe" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="tenant_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tenant Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Jane Smith" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="owner_contact"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Owner Contact</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="9876543211" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="tenant_contact"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tenant Contact</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="9876543212" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="flat_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Type</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="2BHK" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="flat_area_sqft"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Area (sq.ft)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        placeholder="1000" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="member_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Member Type</FormLabel>
                  <Select 
                    value={field.value} 
                    onValueChange={field.onChange}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select member type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="owner">Owner</SelectItem>
                      <SelectItem value="tenant">Tenant</SelectItem>
                      <SelectItem value="committee">Committee Member</SelectItem>
                      <SelectItem value="sct">SCT Member</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="has_share_certificate"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has Share Certificate</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="has_pet"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has Pet</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="has_maid"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has Maid</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="stilt"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has Stilt</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="four_wheelers"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Four Wheelers</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        placeholder="0" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="two_wheelers"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Two Wheelers</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        placeholder="0" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select 
                      value={field.value} 
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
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
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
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
              />
              
              <FormField
                control={form.control}
                name="parking_charges"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Parking Charges (₹)</FormLabel>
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
                control={form.control}
                name="outstanding"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Outstanding (₹)</FormLabel>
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
            </div>
            
            <FormField
              control={form.control}
              name="remarks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Remarks</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Any additional information" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setIsOpen(false)} disabled={isLoading}>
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
  );
};

export default CreateMemberDialog;
