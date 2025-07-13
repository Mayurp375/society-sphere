import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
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
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { SocietyMember } from '@/lib/database.types';

export interface AddFlatBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  members: SocietyMember[];
  onSuccess: () => void;
}

interface FormData {
  flatNumber: string;
  billMonth: string;
  category: string;
  particulars: string;
  amount: number;
  description: string;
}

const CHARGE_CATEGORIES = [
  'Water',
  'Electricity', 
  'Parking',
  'Fine',
  'Maintenance',
  'Sinking Fund',
  'Repairing Fund',
  'Insurance',
  'Other'
];

export default function AddFlatBillDialog({
  open,
  onOpenChange,
  societyId,
  members,
  onSuccess
}: AddFlatBillDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedMember, setSelectedMember] = useState<SocietyMember | null>(null);

  const form = useForm<FormData>({
    defaultValues: {
      flatNumber: '',
      billMonth: new Date().toISOString().split('T')[0].substring(0, 7), // YYYY-MM format
      category: '',
      particulars: '',
      amount: 0,
      description: ''
    }
  });

  const handleFlatNumberChange = (flatNumber: string) => {
    form.setValue('flatNumber', flatNumber);
    const member = members.find(m => m.flat_number === flatNumber);
    setSelectedMember(member || null);
  };

  const onSubmit = async (data: FormData) => {
    if (!user) {
      toast({
        title: 'Error',
        description: 'User not authenticated',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSubmitting(true);

      // Convert YYYY-MM to YYYY-MM-01 for bill_month
      const billMonth = new Date(data.billMonth + '-01');

      // Find member ID for the selected flat
      const member = members.find(m => m.flat_number === data.flatNumber);
      const memberId = member?.id || null;

      // First create the maintenance bill
      const { data: maintenanceBill, error: billError } = await supabase
        .from('maintenance_bills')
        .insert({
          society_id: societyId,
          bill_number: `FLAT-${data.flatNumber}-${Date.now()}`,
          amount: data.amount,
          bill_date: billMonth.toISOString().split('T')[0],
          due_date: billMonth.toISOString().split('T')[0],
          category: data.category,
          particulars: data.particulars,
          description: data.description || null,
          created_by: user.id,
          status: 'pending'
        })
        .select()
        .single();

      if (billError) throw billError;

      // Then create the flat-specific bill entry
      const { error: flatBillError } = await supabase
        .from('maintenance_flat_bill')
        .insert({
          maintenance_bill_id: maintenanceBill.id,
          society_id: societyId,
          flat_number: data.flatNumber,
          wing_building_no: member?.wing_building_no || null,
          particulars: data.particulars,
          amount: data.amount,
          additional_notes: data.description || null,
          created_by: user.id
        });

      if (flatBillError) throw flatBillError;

      

      toast({
        title: 'Success',
        description: `Flat bill for ${data.category} has been added successfully`,
      });

      onSuccess?.();
      onOpenChange(false);
      form.reset();
      setSelectedMember(null);
    } catch (error) {
      console.error('Error adding flat bill:', error);
      toast({
        title: 'Error',
        description: 'Failed to add flat bill',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Flat Bill</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="flatNumber"
              rules={{ required: 'Flat number is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Flat Number</FormLabel>
                  <FormControl>
                    <Select onValueChange={handleFlatNumberChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select flat number" />
                      </SelectTrigger>
                      <SelectContent>
                        {members.map((member) => (
                          <SelectItem key={member.id} value={member.flat_number}>
                            {member.wing_building_no ? `${member.wing_building_no}-${member.flat_number}` : member.flat_number}
                            {member.flat_owner_name && ` (${member.flat_owner_name})`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedMember && (
              <div className="text-sm text-gray-600 p-2 bg-gray-50 rounded">
                <p><strong>Owner:</strong> {selectedMember.flat_owner_name || 'N/A'}</p>
                <p><strong>Phone:</strong> {selectedMember.phone}</p>
                {selectedMember.email && <p><strong>Email:</strong> {selectedMember.email}</p>}
              </div>
            )}

            <FormField
              control={form.control}
              name="billMonth"
              rules={{ required: 'Bill month is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bill Month</FormLabel>
                  <FormControl>
                    <Input 
                      type="month" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              rules={{ required: 'Category is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {CHARGE_CATEGORIES.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="particulars"
              rules={{ required: 'Particulars are required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Particulars</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., Extra Water Usage, Late Payment Fine" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amount"
              rules={{ required: 'Amount is required', min: { value: 0.01, message: 'Amount must be greater than 0' } }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      step="0.01"
                      {...field} 
                      onChange={e => field.onChange(parseFloat(e.target.value) || 0)} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Enter any additional details..." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Adding...' : 'Add Bill'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
} 