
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
  month: string; // e.g. "06"
  year: string;  // e.g. "2024"
  amount: number;
  billDate: string;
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
  const [selectedCategory, setSelectedCategory] = useState<string>('Common');
  const [selectedParticular, setSelectedParticular] = useState<string>('Common');

  // Generate month and year options
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => (currentYear - 2 + i).toString());
  const months = [
    { value: "01", label: "January" },
    { value: "02", label: "February" },
    { value: "03", label: "March" },
    { value: "04", label: "April" },
    { value: "05", label: "May" },
    { value: "06", label: "June" },
    { value: "07", label: "July" },
    { value: "08", label: "August" },
    { value: "09", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  const form = useForm<FormData>({
    defaultValues: {
      month: (new Date().getMonth() + 1).toString().padStart(2, '0'),
      year: new Date().getFullYear().toString(),
      amount: 0,
      billDate: new Date().toISOString().split('T')[0],
      description: 'Society Common Bill (Common)',
    }
  });

  const onSubmit = async (data: FormData) => {
    if (!user) return;

    setIsSubmitting(true);
    try {
      // Generate bill number with month-year format
      const billNumber = `BILL-${data.year}-${data.month}-${Date.now()}`;

      const { error } = await supabase.from('maintenance_bills').insert({
        society_id: societyId,
        bill_number: billNumber,
        flat_number: null, // Setting flat_number to null for society maintenance
        amount: data.amount,
        bill_date: data.billDate,
        due_date: data.billDate,
        category: selectedCategory,
        particulars: selectedParticular,
        description: data.description || 'Society Common Bill (Common)',
        created_by: user.id,
        status: 'pending'
      });

      if (error) {
        console.error('Supabase error:', error);
        throw new Error(error.message);
      }

      toast({
        title: 'Success',
        description: 'Society bill has been created successfully',
      });

      onSuccess?.();
      onOpenChange(false);
      form.reset();
      setSelectedCategory('Common');
      setSelectedParticular('Common');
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
            {/* Month Cycle Selector */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="month"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Month</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select Month" />
                        </SelectTrigger>
                        <SelectContent>
                          {months.map((m) => (
                            <SelectItem key={m.value} value={m.value}>
                              {m.label}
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
                name="year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Year</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select Year" />
                        </SelectTrigger>
                        <SelectContent>
                          {years.map((y) => (
                            <SelectItem key={y} value={y}>
                              {y}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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
                Create Bill
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
