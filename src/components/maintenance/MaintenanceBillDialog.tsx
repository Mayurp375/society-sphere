import { useState } from 'react';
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
  billNumber: string;
  flatNumber: string;
  amount: number;
  billDate: string;
  dueDate: string;
  description: string;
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
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedParticular, setSelectedParticular] = useState<string>('');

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
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bill Number</FormLabel>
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
                name="billDate"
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

            <FormField
              control={form.control}
              name="flatNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Flat Number (Optional)</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select flat" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Flats</SelectItem>
                        {members.map((member) => (
                          <SelectItem key={member.flat_number} value={member.flat_number}>
                            {member.flat_number}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
