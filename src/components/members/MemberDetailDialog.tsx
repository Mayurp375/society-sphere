import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDate } from '@/lib/utils';
import { SocietyMember } from '@/lib/database.types';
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
  SelectValue
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface MemberDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: SocietyMember | null;
  onMemberUpdated?: () => void;
}

const memberFormSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  email: z.string().email({ message: "Please enter a valid email" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
  flat_number: z.string().min(1, { message: "Flat number is required" }),
  member_type: z.string().min(1, { message: "Please select a member type" }),
  wing_building_no: z.string().optional(),
  flat_type: z.string().optional(),
  flat_area_sqft: z.coerce.number().gte(0).optional(),
  four_wheelers: z.coerce.number().gte(0).optional(),
  two_wheelers: z.coerce.number().gte(0).optional(),
  has_maid: z.boolean().optional(),
  has_pet: z.boolean().optional(),
  flat_owner_name: z.string().optional(),
  owner_contact: z.string().optional(),
  tenant_name: z.string().optional(),
  tenant_contact: z.string().optional(),
  has_share_certificate: z.boolean().optional(),
  has_rent_agreement: z.boolean().optional(),
  has_police_verification: z.boolean().optional(),
  has_noc: z.boolean().optional(),
  has_id_proof: z.boolean().optional(),
  has_electricity_bill: z.boolean().optional(),
  has_property_tax: z.boolean().optional(),
  has_maintenance_receipt: z.boolean().optional(),
  maintenance_charge: z.coerce.number().gte(0).optional(),
  parking_charges: z.coerce.number().gte(0).optional(),
  outstanding: z.coerce.number().gte(0).optional(),
  remarks: z.string().optional(),
  stilt: z.boolean().optional(),
});

function MemberDetailDialog({ isOpen, onClose, member, onMemberUpdated }: MemberDetailDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const [ownershipHistory, setOwnershipHistory] = useState<any[]>([]);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');

  const form = useForm<z.infer<typeof memberFormSchema>>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      flat_number: '',
      member_type: '',
      wing_building_no: '',
      flat_type: '',
      flat_area_sqft: 0,
      four_wheelers: 0,
      two_wheelers: 0,
      has_maid: false,
      has_pet: false,
      flat_owner_name: '',
      owner_contact: '',
      tenant_name: '',
      tenant_contact: '',
      has_share_certificate: false,
      has_rent_agreement: false,
      has_police_verification: false,
      has_noc: false,
      has_id_proof: false,
      has_electricity_bill: false,
      has_property_tax: false,
      has_maintenance_receipt: false,
      maintenance_charge: 0,
      parking_charges: 0,
      outstanding: 0,
      remarks: '',
      stilt: false,
    },
  });

  useEffect(() => {
    const fetchMemberDetails = async () => {
      if (member && member.auth_user_id) {
        try {
          const { data, error } = await supabase
            .from('auth_users')
            .select('name, email')
            .eq('id', member.auth_user_id)
            .single();

          if (error) throw error;

          setMemberName(data?.name || '');
          setMemberEmail(data?.email || '');
        } catch (error) {
          console.error('Error fetching member details:', error);
        }
      }
    };

    if (member) {
      fetchMemberDetails();
      
      form.setValue('name', memberName || member.flat_owner_name || '');
      form.setValue('email', memberEmail || member.email || '');
      form.setValue('phone', member.phone || '');
      form.setValue('flat_number', member.flat_number || '');
      form.setValue('member_type', member.member_type || 'regular');
      form.setValue('wing_building_no', member.wing_building_no || '');
      form.setValue('flat_type', member.flat_type || '');
      form.setValue('flat_area_sqft', member.flat_area_sqft || 0);
      form.setValue('four_wheelers', member.four_wheelers || 0);
      form.setValue('two_wheelers', member.two_wheelers || 0);
      form.setValue('has_maid', member.has_maid || false);
      form.setValue('has_pet', member.has_pet || false);
      form.setValue('flat_owner_name', member.flat_owner_name || '');
      form.setValue('owner_contact', member.owner_contact || '');
      form.setValue('tenant_name', member.tenant_name || '');
      form.setValue('tenant_contact', member.tenant_contact || '');
      form.setValue('has_share_certificate', member.has_share_certificate || false);
      form.setValue('has_rent_agreement', member.has_rent_agreement || false);
      form.setValue('has_police_verification', member.has_police_verification || false);
      form.setValue('has_noc', member.has_noc || false);
      form.setValue('has_id_proof', member.has_id_proof || false);
      form.setValue('has_electricity_bill', member.has_electricity_bill || false);
      form.setValue('has_property_tax', member.has_property_tax || false);
      form.setValue('has_maintenance_receipt', member.has_maintenance_receipt || false);
      form.setValue('maintenance_charge', member.maintenance_charge || 0);
      form.setValue('parking_charges', member.parking_charges || 0);
      form.setValue('outstanding', member.outstanding || 0);
      form.setValue('remarks', member.remarks || '');
      form.setValue('stilt', member.stilt || false);
      
      fetchFamilyMembers(member.id);
      fetchOwnershipHistory(member.id);
    }
  }, [member, form, memberName, memberEmail]);

  const fetchFamilyMembers = async (memberId: string) => {
    try {
      const { data, error } = await supabase
        .from('family_members')
        .select('*')
        .eq('society_member_id', memberId)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setFamilyMembers(data || []);
    } catch (error) {
      console.error('Error fetching family members:', error);
    }
  };

  const fetchOwnershipHistory = async (memberId: string) => {
    try {
      const { data, error } = await supabase
        .from('ownership_history')
        .select('*')
        .eq('society_member_id', memberId)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setOwnershipHistory(data || []);
    } catch (error) {
      console.error('Error fetching ownership history:', error);
    }
  };

  const onSubmit = async (values: z.infer<typeof memberFormSchema>) => {
    if (!member) return;
    
    setIsLoading(true);
    
    try {
      // First update the auth_user if it exists
      if (member.auth_user_id) {
        const { error: authError } = await supabase
          .from('auth_users')
          .update({
            name: values.name,
            email: values.email,
            phone: values.phone
          })
          .eq('id', member.auth_user_id);
          
        if (authError) throw authError;
      }
      
      // Now update the society_member
      const { error: memberError } = await supabase
        .from('society_members')
        .update({
          phone: values.phone,
          flat_number: values.flat_number,
          member_type: values.member_type,
          wing_building_no: values.wing_building_no,
          flat_type: values.flat_type,
          flat_area_sqft: values.flat_area_sqft,
          four_wheelers: values.four_wheelers,
          two_wheelers: values.two_wheelers,
          has_maid: values.has_maid,
          has_pet: values.has_pet,
          flat_owner_name: values.flat_owner_name,
          owner_contact: values.owner_contact,
          tenant_name: values.tenant_name,
          tenant_contact: values.tenant_contact,
          has_share_certificate: values.has_share_certificate,
          has_rent_agreement: values.has_rent_agreement,
          has_police_verification: values.has_police_verification,
          has_noc: values.has_noc,
          has_id_proof: values.has_id_proof,
          has_electricity_bill: values.has_electricity_bill,
          has_property_tax: values.has_property_tax,
          has_maintenance_receipt: values.has_maintenance_receipt,
          maintenance_charge: values.maintenance_charge,
          parking_charges: values.parking_charges,
          outstanding: values.outstanding,
          remarks: values.remarks,
          stilt: values.stilt,
          email: values.email
        })
        .eq('id', member.id);
        
      if (memberError) throw memberError;
      
      toast.success('Member updated successfully');
      
      // Call the update callback to refresh the member list
      if (onMemberUpdated) {
        onMemberUpdated();
      }
      
      onClose();
      
    } catch (error: any) {
      console.error('Error updating member:', error);
      toast.error(error.message || 'Failed to update member');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Member Details</DialogTitle>
          <DialogDescription>
            View and edit member information
          </DialogDescription>
        </DialogHeader>
        
        <Tabs 
          value={activeTab} 
          onValueChange={setActiveTab} 
          className="w-full pt-2"
        >
          <TabsList className="grid grid-cols-3 mb-4">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="details">Flat Details</TabsTrigger>
            <TabsTrigger value="documents">Documents & Charges</TabsTrigger>
          </TabsList>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                          <Input {...field} type="email" />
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
                          <Input {...field} />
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
                          <Input {...field} />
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
                        <FormLabel>Wing/Building No.</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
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
                            <SelectItem value="regular">Regular Member</SelectItem>
                            <SelectItem value="committee">Committee Member</SelectItem>
                            <SelectItem value="sct">SCT Member</SelectItem>
                            <SelectItem value="tenant">Tenant</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="flat_owner_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Flat Owner Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="owner_contact"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Owner Contact</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                {form.watch('member_type') === 'tenant' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <FormField
                      control={form.control}
                      name="tenant_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tenant Name</FormLabel>
                          <FormControl>
                            <Input {...field} />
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
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
                
                {member && (
                  <div className="pt-4">
                    <h3 className="text-sm font-medium mb-2">Family Members</h3>
                    <div className="border rounded-md">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Relation</TableHead>
                            <TableHead>Age</TableHead>
                            <TableHead>Sex</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {familyMembers.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                                No family members added
                              </TableCell>
                            </TableRow>
                          ) : (
                            familyMembers.map((family) => (
                              <TableRow key={family.id}>
                                <TableCell>{family.name}</TableCell>
                                <TableCell>{family.relation}</TableCell>
                                <TableCell>{family.age}</TableCell>
                                <TableCell>{family.sex}</TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="flat_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Flat Type</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="1BHK, 2BHK, etc." />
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
                          <Input {...field} type="number" min="0" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="four_wheelers"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Four Wheelers</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" min="0" />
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
                          <Input {...field} type="number" min="0" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="stilt"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">Has Stilt Parking</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_maid"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">Has Maid</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_pet"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">Has Pet</FormLabel>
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
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {member && (
                  <div className="pt-4">
                    <h3 className="text-sm font-medium mb-2">Ownership History</h3>
                    <div className="border rounded-md">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Owner Name</TableHead>
                            <TableHead>From</TableHead>
                            <TableHead>To</TableHead>
                            <TableHead>Documents</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {ownershipHistory.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                                No ownership history available
                              </TableCell>
                            </TableRow>
                          ) : (
                            ownershipHistory.map((history) => (
                              <TableRow key={history.id}>
                                <TableCell>{history.owner_name}</TableCell>
                                <TableCell>{formatDate(history.buying_date)}</TableCell>
                                <TableCell>{formatDate(history.transfer_date)}</TableCell>
                                <TableCell>{history.has_documents ? 'Yes' : 'No'}</TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="documents" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="has_share_certificate"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">Share Certificate</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_rent_agreement"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">Rent Agreement</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_police_verification"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">Police Verification</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_noc"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">NOC</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_id_proof"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">ID Proof</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_electricity_bill"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">Electricity Bill</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_property_tax"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">Property Tax</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_maintenance_receipt"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 border-gray-300 rounded"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="m-0">Maintenance Receipt</FormLabel>
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                  <FormField
                    control={form.control}
                    name="maintenance_charge"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Maintenance Charge</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" min="0" />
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
                        <FormLabel>Parking Charges</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" min="0" />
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
                        <FormLabel>Outstanding</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" min="0" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={onClose} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export default MemberDetailDialog;
