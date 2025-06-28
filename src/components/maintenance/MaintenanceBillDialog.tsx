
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

interface MaintenanceBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  members: { flat_number: string }[];
  onSuccess?: () => void;
}

interface FormData {
  billingCycle: 'current' | 'selected';
  selectedMonth?: string;
  billNumber: string;
  amount: number;
  billDate: string;
  description: string;
}

interface ExistingBill {
  id: string;
  bill_number: string;
  amount: number;
  description?: string;
  bill_date: string;
}

const categoryOptions = [
  { category: "Common Area Maintenance", particulars: ["Cleaning", "Security", "Gardening", "Lighting in lobbies, corridors, and open spaces"] },
  { category: "Lift Maintenance", particulars: ["Repairs", "Servicing", "Electricity used for elevators"] },
  { category: "Security Services", particulars: ["Salary of guards", "CCTV monitoring", "Intercom systems"] },
  { category: "Water Supply (Common)", particulars: ["Borewell/pipeline maintenance", "Common tank cleaning", "Water pump repair"] },
  { category: "Electricity (Common)", particulars: ["Corridor lights", "Street lighting", "Clubhouse electricity"] },
  { category: "Clubhouse & Amenities", particulars: ["Gym", "Swimming pool", "Park maintenance", "Event halls"] },
  { category: "Garbage Disposal", particulars: ["Vendor charges for waste collection and disposal"] },
  { category: "Society Staff Wages", particulars: ["Salaries for cleaners", "Gardeners", "Admin", "Maintenance staff"] },
  { category: "Building Insurance", particulars: ["Fire", "Earthquake", "Structural damage coverage"] },
  { category: "Annual General Body", particulars: ["Admin costs for meetings", "Stationery", "Auditing"] },
  { category: "Legal/Statutory Charges", particulars: ["Audit fees", "Legal consultation", "License renewals"] },
  { category: "Reserve/Sinking Fund", particulars: ["Future major repairs like repainting", "Building structural repairs"] },
];

export default function MaintenanceBillDialog({
  open,
  onOpenChange,
  societyId,
  members,
  onSuccess
}: MaintenanceBillDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Common');
  const [selectedParticular, setSelectedParticular] = useState<string>('Common');
  const [existingBills, setExistingBills] = useState<ExistingBill[]>([]);
  const [selectedExistingBill, setSelectedExistingBill] = useState<ExistingBill | null>(null);

  const form = useForm<FormData>({
    defaultValues: {
      billingCycle: 'current',
      selectedMonth: new Date().toISOString().slice(0, 7),
      billNumber: '',
      amount: 0,
      billDate: new Date().toISOString().split('T')[0],
      description: 'Society Common Bill (Common)',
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

    const currentDate = new Date();
    const billNumber = data.billNumber || `BILL-${currentDate.getFullYear()}-${(currentDate.getMonth() + 1).toString().padStart(2, '0')}-${Date.now()}`;
    
    let successCount = 0;
    let failureCount = 0;

    for (const member of members) {
      try {
        // Generate a unique bill number for each member
        const memberBillNumber = `${billNumber}-${member.flat_number}`;
        
        const billData = {
          society_id: societyId,
          bill_number: memberBillNumber,
          flat_number: member.flat_number,
          amount: data.amount,
          bill_date: data.billDate,
          due_date: data.billDate,
          category: selectedCategory,
          particulars: selectedParticular,
          description: data.description || 'Society Common Bill (Common)',
          created_by: user.id,
          status: 'pending'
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
        const newChargeDescription = `Society Common Bill (${selectedParticular}) - ₹${data.amount}`;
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
          // Create single society-level bill for selected month
          const selectedDate = new Date(data.selectedMonth + '-01');
          const billNumber = data.billNumber || `BILL-${selectedDate.getFullYear()}-${(selectedDate.getMonth() + 1).toString().padStart(2, '0')}-${Date.now()}`;

          const { error } = await supabase.from('maintenance_bills').insert({
            society_id: societyId,
            bill_number: billNumber,
            flat_number: null, // Society-level bill
            amount: data.amount,
            bill_date: data.billDate,
            due_date: data.billDate,
            category: selectedCategory,
            particulars: selectedParticular,
            description: data.description || 'Society Common Bill (Common)',
            created_by: user.id,
            status: 'pending'
          });

          if (error) throw error;

          toast({
            title: 'Success',
            description: 'Society bill has been created successfully',
          });
        }
      }

      onSuccess?.();
      onOpenChange(false);
      form.reset();
      setSelectedCategory('Common');
      setSelectedParticular('Common');
      setSelectedExistingBill(null);
    } catch (error: any) {
      console.error('Error creating bill:', error);
      toast({
        title: 'Error',
        description: `Failed to create bill: ${error.message}`,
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
          <DialogTitle>Add Society Bill</DialogTitle>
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
                      <p className="font-medium text-blue-900">Updating existing society bill:</p>
                      <p className="text-sm text-blue-700">Bill: {selectedExistingBill.bill_number}</p>
                      <p className="text-sm text-blue-700">Current amount: ₹{selectedExistingBill.amount}</p>
                      <p className="text-sm text-blue-700">New total will be: ₹{selectedExistingBill.amount + (form.watch('amount') || 0)}</p>
                    </div>
                  )}
                </FormItem>
              )}
            />

            <div>
              <FormField
                control={form.control}
                name="billDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bill Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} className="w-full" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Category</label>
                <Select
                  value={selectedCategory}
                  onValueChange={(value) => {
                    setSelectedCategory(value);
                    setSelectedParticular('Common');
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Common">Common</SelectItem>
                    {categoryOptions.map((option) => (
                      <SelectItem key={option.category} value={option.category}>
                        {option.category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Particulars</label>
                <Select
                  value={selectedParticular}
                  onValueChange={setSelectedParticular}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Particulars" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Common">Common</SelectItem>
                    {selectedCategory !== 'Common' && categoryOptions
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
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Amount {selectedExistingBill ? '(Additional)' : ''} 
                    {form.watch('billingCycle') === 'current' ? '(Per Member)' : ''}
                  </FormLabel>
                  <FormControl>
                    <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} />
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
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Processing...' : (selectedExistingBill ? 'Update Bill' : 'Create Bill')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
