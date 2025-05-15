import React, { useState, useEffect } from 'react';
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
import { supabase } from '@/integrations/supabase/client';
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
  has_rent_agreement: z.boolean().default(false),
  has_police_verification: z.boolean().default(false),
  has_noc: z.boolean().default(false),
  has_id_proof: z.boolean().default(false),
  has_electricity_bill: z.boolean().default(false),
  has_property_tax: z.boolean().default(false),
  has_maintenance_receipt: z.boolean().default(false),
  remarks: z.string().optional(),
  status: z.string().default('active'),
});

interface FlatInfoDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: SocietyMember;
}

const FlatInfoDialog: React.FC<FlatInfoDialogProps> = ({ isOpen, onClose, member }) => {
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
      has_rent_agreement: false,
      has_police_verification: false,
      has_noc: false,
      has_id_proof: false,
      has_electricity_bill: false,
      has_property_tax: false,
      has_maintenance_receipt: false,
      remarks: '',
      status: 'active',
    },
  });

  useEffect(() => {
    if (member) {
      form.reset({
        flat_number: member.flat_number || '',
        wing_building_no: member.wing_building_no || '',
        phone: member.phone || '',
        email: member.email || '',
        flat_owner_name: member.flat_owner_name || '',
        tenant_name: member.tenant_name || '',
        owner_contact: member.owner_contact || '',
        tenant_contact: member.tenant_contact || '',
        flat_type: member.flat_type || '',
        flat_area_sqft: member.flat_area_sqft || 0,
        member_type: member.member_type || 'owner',
        has_share_certificate: member.has_share_certificate || false,
        has_pet: member.has_pet || false,
        has_maid: member.has_maid || false,
        stilt: member.stilt || false,
        four_wheelers: member.four_wheelers || 0,
        two_wheelers: member.two_wheelers || 0,
        maintenance_charge: member.maintenance_charge as number || 0,
        parking_charges: member.parking_charges as number || 0,
        outstanding: member.outstanding as number || 0,
        has_rent_agreement: member.has_rent_agreement || false,
        has_police_verification: member.has_police_verification || false,
        has_noc: member.has_noc || false,
        has_id_proof: member.has_id_proof || false,
        has_electricity_bill: member.has_electricity_bill || false,
        has_property_tax: member.has_property_tax || false,
        has_maintenance_receipt: member.has_maintenance_receipt || false,
        remarks: member.remarks || '',
        status: member.status || 'active',
      });
    }
  }, [member, form]);

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    if (!member?.id) return;

    try {
      setIsLoading(true);

      const updateData = {
        flat_number: data.flat_number,
        wing_building_no: data.wing_building_no || null,
        phone: data.phone,
        email: data.email ? data.email.trim().toLowerCase() : null,
        flat_owner_name: data.flat_owner_name || null,
        tenant_name: data.tenant_name || null,
        owner_contact: data.owner_contact || null,
        tenant_contact: data.tenant_contact || null,
        flat_type: data.flat_type || null,
        flat_area_sqft: data.flat_area_sqft || null,
        member_type: data.member_type,
        has_share_certificate: data.has_share_certificate,
        has_pet: data.has_pet,
        has_maid: data.has_maid,
        stilt: data.stilt,
        four_wheelers: data.four_wheelers,
        two_wheelers: data.two_wheelers,
        maintenance_charge: parseFloat(data.maintenance_charge.toString()) || 0,
        parking_charges: parseFloat(data.parking_charges.toString()) || 0,
        outstanding: parseFloat(data.outstanding.toString()) || 0,
        has_rent_agreement: data.has_rent_agreement,
        has_police_verification: data.has_police_verification,
        has_noc: data.has_noc,
        has_id_proof: data.has_id_proof,
        has_electricity_bill: data.has_electricity_bill,
        has_property_tax: data.has_property_tax,
        has_maintenance_receipt: data.has_maintenance_receipt,
        remarks: data.remarks || null,
        status: data.status,
      };

      const { error } = await supabase
        .from('society_members')
        .update(updateData)
        .eq('id', member.id);

      if (error) throw error;

      toast.success('Flat information updated successfully');
      onClose();
    } catch (error) {
      console.error('Error updating flat information:', error);
      toast.error('Failed to update flat information');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit Flat Information</DialogTitle>
          <DialogDescription>
            Update the details of the society member's flat.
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="has_rent_agreement"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has Rent Agreement</FormLabel>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="has_police_verification"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has Police Verification</FormLabel>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="has_noc"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has NOC</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="has_id_proof"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has ID Proof</FormLabel>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="has_electricity_bill"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has Electricity Bill</FormLabel>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="has_property_tax"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Has Property Tax</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="has_maintenance_receipt"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Has Maintenance Receipt</FormLabel>
                  </div>
                </FormItem>
              )}
            />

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
              <Button variant="outline" type="button" onClick={onClose} disabled={isLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Updating...' : 'Update Information'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default FlatInfoDialog;
