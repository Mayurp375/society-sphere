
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

export interface SocietyMaintenanceBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  members: SocietyMember[];
  onSuccess: () => void;
}

interface FormData {
  billNumber: string;
  amount: number;
  billDate: string;
  description: string;
  selectedMonth?: string;
  billingCycle: 'current' | 'selected';
}

interface ExistingBill {
  id: string;
  bill_number: string;
  amount: number;
  description?: string;
  bill_date: string;
}

export default function SocietyMaintenanceBillDialog({
  open,
  onOpenChange,
  societyId,
  members,
  onSuccess
}: SocietyMaintenanceBillDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingBills, setExistingBills] = useState<ExistingBill[]>([]);
  const [selectedExistingBill, setSelectedExistingBill] = useState<ExistingBill | null>(null);

  const form = useForm<FormData>({
    defaultValues: {
      billNumber: '',
      amount: 0,
      billDate: new Date().toISOString().split('T')[0],
      description: '',
      selectedMonth: new Date().toISOString().slice(0, 7),
      billingCycle: 'current',
    }
  });

  // Fetch existing society bills when dialog opens
  useEffect(() => {
    if (open && societyId) {
      fetchExistingSocietyBills();
    }
  }, [open, societyId]);

  const fetchExistingSocietyBills = async () => {
    try {
      const { data, error } = await supabase
        .from('maintenance_bills')
        .select('id, bill_number, amount, description, bill_date')
        .eq('society_id', societyId)
        .is('flat_number', null) // Society-level bills have null flat_number
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        setExistingBills(data);
      }
    } catch (error) {
      console.error('Error fetching existing society bills:', error);
    }
  };

  const formatBillDisplayText = (bill: ExistingBill) => {
    return `${bill.bill_number} - Society Bill (₹${bill.amount}) - ${new Date(bill.bill_date).toLocaleDateString()}`;
  };

  const handleBillSelection = (billNumber: string) => {
    const selectedBill = existingBills.find(bill => bill.bill_number === billNumber);
    if (selectedBill) {
      setSelectedExistingBill(selectedBill);
      form.setValue('billNumber', billNumber);
    } else {
      setSelectedExistingBill(null);
      form.setValue('billNumber', billNumber);
    }
  };

  const generateBillsForMembers = async (data: FormData) => {
    if (!user) return;

    const billsToCreate = [];
    let successCount = 0;
    let failureCount = 0;

    for (const member of members) {
      try {
        // Generate a unique bill number for each member
        const memberBillNumber = `${data.billNumber}-${member.flat_number}`;
        
        const billData = {
          society_id: societyId,
          bill_number: memberBillNumber,
          flat_number: member.flat_number,
          amount: data.amount,
          bill_date: data.billDate,
          due_date: data.billDate,
          category: 'Common',
          particulars: 'Common',
          description: data.description || 'Society Common Bill (Common)',
          created_by: user.id,
          status: 'pending',
          month_id: data.selectedMonth || new Date().toISOString().slice(0, 7)
        };

        const { error } = await supabase.from('maintenance_bills').insert(billData);

        if (error) {
          console.error(`Error creating bill for ${member.flat_number}:`, error);
          failureCount++;
        } else {
          successCount++;
        }
      } catch (error) {
        console.error(`Error processing member ${member.flat_number}:`, error);
        failureCount++;
      }
    }

    return { successCount, failureCount };
  };

  const onSubmit = async (data: FormData) => {
    if (!user) return;
    
    setIsSubmitting(true);
    try {
      if (selectedExistingBill) {
        // Update existing society bill
        const newAmount = selectedExistingBill.amount + data.amount;
        const existingDescription = selectedExistingBill.description || '';
        const newChargeDescription = `Society Common Bill (Common) - ₹${data.amount}`;
        const updatedDescription = existingDescription 
          ? `${existingDescription}\n\nAdditional Charges:\n${newChargeDescription}`
          : `Additional Charges:\n${newChargeDescription}`;

        const { error } = await supabase
          .from('maintenance_bills')
          .update({
            amount: newAmount,
            description: updatedDescription,
            category: 'Common',
            particulars: 'Common',
          })
          .eq('id', selectedExistingBill.id);

        if (error) throw error;

        toast({
          title: 'Success',
          description: `Society bill ${data.billNumber} has been updated with additional common charges`,
        });
      } else {
        if (data.billingCycle === 'current') {
          // Generate bills for all members for current billing cycle
          const { successCount, failureCount } = await generateBillsForMembers(data);
          
          toast({
            title: 'Success',
            description: `Generated ${successCount} bills for society members${failureCount > 0 ? ` (${failureCount} failed)` : ''}`,
          });
        } else {
          // Create main maintenance bill first
          const { data: maintenanceBill, error: billError } = await supabase
            .from('maintenance_bills')
            .insert({
              society_id: societyId,
              bill_number: data.billNumber,
              amount: data.amount,
              bill_date: data.billDate,
              due_date: data.billDate,
              category: 'Common',
              particulars: 'Common',
              description: data.description || 'Society Common Bill (Common)',
              created_by: user.id,
              status: 'pending',
              month_id: data.selectedMonth || new Date().toISOString().slice(0, 7)
            })
            .select()
            .single();

          if (billError) throw billError;

          // Then create society-specific bill entry
          const { error: societyBillError } = await supabase
            .from('maintenance_society_bill')
            .insert({
              maintenance_bill_id: maintenanceBill.id,
              society_id: societyId,
              bill_number: data.billNumber,
              particulars: 'Common',
              category: 'Common',
              amount: data.amount,
              bill_date: data.billDate,
              month_id: data.selectedMonth || new Date().toISOString().slice(0, 7),
              description: data.description || 'Society Common Bill (Common)',
              created_by: user.id
            });

          if (societyBillError) throw societyBillError;

          toast({
            title: 'Success',
            description: `New society common bill ${data.billNumber} has been created successfully`,
          });
        }
      }

      onSuccess?.();
      onOpenChange(false);
      form.reset();
      setSelectedExistingBill(null);
    } catch (error) {
      console.error('Error processing society bill:', error);
      toast({
        title: 'Error',
        description: 'Failed to process society bill',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Add Society Common Bill</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="billingCycle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Billing Cycle</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select billing cycle" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="current">Current Billing Cycle (All Members)</SelectItem>
                      <SelectItem value="selected">Selected Month</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.watch('billingCycle') === 'selected' && (
              <FormField
                control={form.control}
                name="selectedMonth"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Month</FormLabel>
                    <FormControl>
                      <Input type="month" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="billNumber"
              rules={{ required: 'Bill number is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Bill Number</FormLabel>
                  <Select 
                    value={field.value} 
                    onValueChange={(value) => {
                      field.onChange(value);
                      handleBillSelection(value);
                    }}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select existing bill to update" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {existingBills
                        .filter((bill) => bill.bill_number && bill.bill_number.trim() !== '')
                        .map((bill) => (
                          <SelectItem key={bill.id} value={bill.bill_number}>
                            {formatBillDisplayText(bill)}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                  <div className="mt-2">
                    <Input 
                      placeholder="Or enter new bill number"
                      value={field.value}
                      onChange={(e) => {
                        field.onChange(e.target.value);
                        handleBillSelection(e.target.value);
                      }}
                    />
                  </div>
                  {selectedExistingBill && (
                    <div className="mt-2 p-3 bg-blue-50 rounded-md border">
                      <p className="font-medium text-blue-900">Updating existing society bill:</p>
                      <p className="text-sm text-blue-700">Bill: {selectedExistingBill.bill_number}</p>
                      <p className="text-sm text-blue-700">Current amount: ₹{selectedExistingBill.amount}</p>
                      <p className="text-sm text-blue-700">New total will be: ₹{selectedExistingBill.amount + (form.watch('amount') || 0)}</p>
                    </div>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="billDate"
              rules={{ required: 'Bill date is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bill Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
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
                  <FormLabel>
                    Amount {selectedExistingBill ? '(Additional)' : ''}
                    {form.watch('billingCycle') === 'current' && ' (Per Member)'}
                  </FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      step="0.01"
                      {...field} 
                      onChange={e => field.onChange(parseFloat(e.target.value) || 0)} 
                    />
                  </FormControl>
                  <FormMessage />
                  {form.watch('billingCycle') === 'current' && (
                    <p className="text-sm text-muted-foreground">
                      This amount will be charged to each of the {members.length} active members
                    </p>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Additional Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Default: Society Common Bill (Common)" />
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
                {isSubmitting ? 'Processing...' : (selectedExistingBill ? 'Update Bill' : 'Create Bill')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
