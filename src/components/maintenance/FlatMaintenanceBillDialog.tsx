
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

export interface MaintenanceBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  members: SocietyMember[];
  flatNumber?: string;
  onSuccess: () => void;
}

interface FormData {
  billNumber: string;
  amount: number;
  billDate: string;
  description: string;
}

interface ExistingBill {
  id: string;
  bill_number: string;
  flat_number: string;
  wing_building_no?: string;
  amount: number;
  description?: string;
}

const categoryOptions = [
  { category: "Others", particulars: ["Miscellaneous charges", "Special assessments", "Administrative fees"] },
  { category: "Rental", particulars: ["Monthly rent", "Security deposit", "Advance rent", "Lease charges"] },
  { category: "Penalty", particulars: ["Late payment penalty", "Rule violation penalty", "Damage penalty", "Non-compliance fine"] },
];

export default function FlatMaintenanceBillDialog({
  open,
  onOpenChange,
  societyId,
  members,
  onSuccess
}: MaintenanceBillDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedParticular, setSelectedParticular] = useState<string>('');
  const [existingBills, setExistingBills] = useState<ExistingBill[]>([]);
  const [selectedExistingBill, setSelectedExistingBill] = useState<ExistingBill | null>(null);

  const form = useForm<FormData>({
    defaultValues: {
      billNumber: '',
      amount: 0,
      billDate: new Date().toISOString().split('T')[0],
      description: '',
    }
  });

  // Fetch existing bills when dialog opens
  useEffect(() => {
    if (open && societyId) {
      fetchExistingBills();
    }
  }, [open, societyId]);

  const fetchExistingBills = async () => {
    try {
      const { data, error } = await supabase
        .from('maintenance_bills')
        .select('id, bill_number, flat_number, amount, description')
        .eq('society_id', societyId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        // Get wing info for each bill by matching with members
        const billsWithWing = data.map(bill => {
          const member = members.find(m => m.flat_number === bill.flat_number);
          return {
            ...bill,
            wing_building_no: member?.wing_building_no || ''
          };
        });
        setExistingBills(billsWithWing);
      }
    } catch (error) {
      console.error('Error fetching existing bills:', error);
    }
  };

  const formatBillDisplayText = (bill: ExistingBill) => {
    const wingPart = bill.wing_building_no ? ` - ${bill.wing_building_no}` : '';
    const flatPart = bill.flat_number ? ` - ${bill.flat_number}` : '';
    return `${bill.bill_number}${flatPart}${wingPart} (₹${bill.amount})`;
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

  const onSubmit = async (data: FormData) => {
    if (!user) return;
    
    if (!selectedCategory || !selectedParticular) {
      toast({
        title: 'Error',
        description: 'Please select both category and particulars',
        variant: 'destructive',
      });
      return;
    }
    
    setIsSubmitting(true);
    try {
      if (selectedExistingBill) {
        // Update existing bill by adding the new amount and updating description
        const newAmount = selectedExistingBill.amount + data.amount;
        const existingDescription = selectedExistingBill.description || '';
        const newChargeDescription = `${selectedCategory}: ${selectedParticular} - ₹${data.amount}`;
        const updatedDescription = existingDescription 
          ? `${existingDescription}\n\nAdditional Charges:\n${newChargeDescription}`
          : `Additional Charges:\n${newChargeDescription}`;

        const { error } = await supabase
          .from('maintenance_bills')
          .update({
            amount: newAmount,
            description: updatedDescription,
            category: selectedCategory,
            particulars: selectedParticular,
          })
          .eq('id', selectedExistingBill.id);

        if (error) throw error;

        toast({
          title: 'Success',
          description: `Bill ${data.billNumber} has been updated with additional ${selectedCategory.toLowerCase()} charges`,
        });
      } else {
        // Create new bill with flat number from members
        const selectedMember = members.find(m => m.flat_number);
        const flatNumber = selectedMember?.flat_number || null;

        const { error } = await supabase.from('maintenance_bills').insert({
          society_id: societyId,
          bill_number: data.billNumber,
          flat_number: flatNumber,
          amount: data.amount,
          bill_date: data.billDate,
          due_date: data.billDate,
          category: selectedCategory,
          particulars: selectedParticular,
          description: data.description || null,
          created_by: user.id,
          status: 'pending'
        });

        if (error) throw error;

        toast({
          title: 'Success',
          description: `New ${selectedCategory.toLowerCase()} bill ${data.billNumber} has been created successfully`,
        });
      }

      onSuccess?.();
      onOpenChange(false);
      form.reset();
      setSelectedCategory('');
      setSelectedParticular('');
      setSelectedExistingBill(null);
    } catch (error) {
      console.error('Error processing bill:', error);
      toast({
        title: 'Error',
        description: 'Failed to process bill',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Flat Bill</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                      {existingBills.map((bill) => (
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
                      <p className="font-medium text-blue-900">Updating existing bill:</p>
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

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Category *</label>
                <Select
                  value={selectedCategory}
                  onValueChange={(value) => {
                    setSelectedCategory(value);
                    setSelectedParticular('');
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((option) => (
                      <SelectItem key={option.category} value={option.category}>
                        {option.category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Particulars *</label>
                <Select
                  value={selectedParticular}
                  onValueChange={setSelectedParticular}
                  disabled={!selectedCategory}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Particulars" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions
                      .find((option) => option.category === selectedCategory)
                      ?.particulars.map((particular) => (
                        <SelectItem key={particular} value={particular}>
                          {particular}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <FormField
              control={form.control}
              name="amount"
              rules={{ required: 'Amount is required', min: { value: 0.01, message: 'Amount must be greater than 0' } }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Amount {selectedExistingBill ? '(Additional)' : ''}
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
                    <Textarea {...field} placeholder="Enter any additional notes..." />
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
                disabled={isSubmitting || !selectedCategory || !selectedParticular}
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
