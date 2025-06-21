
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
  flatNumber: string;
  amount: number;
  billDate: string;
  dueDate: string;
  description: string;
}

interface ExistingBill {
  id: string;
  bill_number: string;
  flat_number: string;
  wing_building_no?: string;
}

const categoryOptions = [
  { category: "Plumbing Repairs (Internal)", particulars: ["Pipe leaks", "Tap/faucet repairs within the flat"] },
  { category: "Electrical Repairs (Internal)", particulars: ["Switchboard", "Internal wiring", "Fan/light repair"] },
  { category: "Pest Control (Flat-specific)", particulars: ["Termite or rodent control inside the flat"] },
  { category: "Interior Cleaning", particulars: ["Deep cleaning services paid by the flat owner"] },
  { category: "Painting (Flat)", particulars: ["Wall painting", "Touch-ups inside the flat"] },
  { category: "Appliance Maintenance", particulars: ["AC", "Geyser", "Chimney servicing (if arranged through society on a request)"] },
  { category: "Water Meter Maintenance", particulars: ["Calibration or repairs for separate flat meters"] },
  { category: "Flat Renovation Fees", particulars: ["Charges to society for renovation work (noise, debris removal, wear & tear)"] },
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
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedParticular, setSelectedParticular] = useState<string>('');
  const [existingBills, setExistingBills] = useState<ExistingBill[]>([]);

  const form = useForm<FormData>({
    defaultValues: {
      billNumber: '',
      flatNumber: '',
      amount: 0,
      billDate: new Date().toISOString().split('T')[0],
      dueDate: new Date().toISOString().split('T')[0],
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
        .select('id, bill_number, flat_number')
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
    return `${bill.bill_number}${flatPart}${wingPart}`;
  };

  const onSubmit = async (data: FormData) => {
    if (!user) return;
    
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('maintenance_bills').insert({
        society_id: societyId,
        bill_number: data.billNumber,
        flat_number: data.flatNumber || null,
        amount: data.amount,
        bill_date: data.billDate,
        due_date: data.dueDate,
        category: selectedCategory,
        particulars: selectedParticular,
        description: data.description || null,
        created_by: user.id,
        status: 'pending'
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Bill has been created successfully',
      });

      onSuccess?.();
      onOpenChange(false);
      form.reset();
      setSelectedCategory('');
      setSelectedParticular('');
    } catch (error) {
      console.error('Error creating bill:', error);
      toast({
        title: 'Error',
        description: 'Failed to create bill',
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
          <DialogTitle>Add Maintenance Bill</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="billNumber"
              rules={{ required: 'Bill number is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bill Number</FormLabel>
                  <Select 
                    value={field.value} 
                    onValueChange={field.onChange}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select existing bill or enter new" />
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
                      onChange={field.onChange}
                    />
                  </div>
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="flatNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Flat Number</FormLabel>
                  <Select 
                    value={field.value} 
                    onValueChange={field.onChange}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select flat" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="all">All Flats</SelectItem>
                      {members.map((member) => (
                        <SelectItem key={member.flat_number} value={member.flat_number}>
                          {member.flat_number}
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
                name="dueDate"
                rules={{ required: 'Due date is required' }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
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
                    setSelectedParticular(''); // Reset particulars when category changes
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
                <label className="text-sm font-medium mb-1 block">Particulars</label>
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
              rules={{ required: 'Amount is required', min: { value: 0, message: 'Amount must be positive' } }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} />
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
                Create Bill
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
