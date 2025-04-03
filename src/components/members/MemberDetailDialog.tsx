
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface MemberDetailDialogProps {
  member: SocietyMember | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

const memberSchema = z.object({
  flat_number: z.string().min(1, 'Flat number is required'),
  member_type: z.string().min(1, 'Member type is required'),
  flat_owner_name: z.string().min(1, 'Name is required'),
  phone: z.string().min(1, 'Phone is required'),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  wing_building_no: z.string().optional(),
  tenant_name: z.string().optional(),
  owner_contact: z.string().optional(),
  tenant_contact: z.string().optional(),
  status: z.string().default('active'),
});

const MemberDetailDialog: React.FC<MemberDetailDialogProps> = ({
  member,
  isOpen,
  onClose,
  onSave,
}) => {
  const form = useForm<z.infer<typeof memberSchema>>({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      flat_number: member?.flat_number || '',
      member_type: member?.member_type || 'self_occupied',
      flat_owner_name: member?.flat_owner_name || '',
      phone: member?.phone || '',
      email: member?.email || '',
      wing_building_no: member?.wing_building_no || '',
      tenant_name: member?.tenant_name || '',
      owner_contact: member?.owner_contact || '',
      tenant_contact: member?.tenant_contact || '',
      status: member?.status || 'active',
    },
  });

  React.useEffect(() => {
    if (member) {
      form.reset({
        flat_number: member.flat_number || '',
        member_type: member.member_type || 'self_occupied',
        flat_owner_name: member.flat_owner_name || '',
        phone: member.phone || '',
        email: member.email || '',
        wing_building_no: member.wing_building_no || '',
        tenant_name: member.tenant_name || '',
        owner_contact: member.owner_contact || '',
        tenant_contact: member.tenant_contact || '',
        status: member.status || 'active',
      });
    }
  }, [member, form]);

  const onSubmit = async (values: z.infer<typeof memberSchema>) => {
    if (!member?.id || !member.society_id) {
      toast.error('Member information is incomplete');
      return;
    }

    try {
      const { error } = await supabase
        .from('society_members')
        .update(values)
        .eq('id', member.id);

      if (error) throw error;

      toast.success('Member updated successfully');
      onSave();
      onClose();
    } catch (error: any) {
      console.error('Error updating member:', error);
      toast.error(`Failed to update member: ${error.message}`);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Member Details</DialogTitle>
          <DialogDescription>
            View or update member information.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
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
                    <FormLabel>Wing/Building</FormLabel>
                    <FormControl>
                      <Input {...field} />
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
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select member type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="self_occupied">Self Occupied</SelectItem>
                      <SelectItem value="let_out">Let Out</SelectItem>
                      <SelectItem value="owner">Owner</SelectItem>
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
                  <FormLabel>Owner Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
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
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {(form.watch('member_type') === 'let_out' || form.watch('member_type') === 'tenant') && (
              <>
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
              </>
            )}

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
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

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default MemberDetailDialog;
