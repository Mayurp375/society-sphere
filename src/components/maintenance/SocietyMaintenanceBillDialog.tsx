
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

interface SocietyMaintenanceBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  onSuccess: () => void;
}

interface FormData {
  particulars: string;
  amount: number;
  billMonth: string;
  category: string;
  additionalNotes?: string;
}

const CHARGE_CATEGORIES = [
  "Electricity",
  "Water",
  "Security",
  "Maintenance", 
  "Cleaning",
  "Garden",
  "Elevator",
  "Generator",
  "Insurance",
  "Repairs",
  "Other"
];

export default function SocietyMaintenanceBillDialog({
  open,
  onOpenChange,
  societyId,
  onSuccess,
}: SocietyMaintenanceBillDialogProps) {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: {
      billMonth: format(new Date(), "yyyy-MM-dd"),
      category: "Maintenance",
    },
  });

  const onSubmit = async (data: FormData) => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('maintenance_society_bill')
        .insert({
          society_id: societyId,
          particulars: data.particulars,
          amount: data.amount,
          bill_month: data.billMonth,
          additional_notes: data.additionalNotes || null,
          created_by: user.id,
          status: 'pending',
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Society bill added successfully!",
      });

      reset();
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error adding society bill:', error);
      toast({
        title: "Error",
        description: "Failed to add society bill. Please try again.",
        variant: "destructive",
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
          <DialogDescription>
            Add an additional charge for the entire society.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="billMonth">Bill Month</Label>
              <Input
                id="billMonth"
                type="date"
                {...register("billMonth", {
                  required: "Bill month is required",
                })}
              />
              {errors.billMonth && (
                <span className="text-sm text-destructive">
                  {errors.billMonth.message}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={watch("category")}
                onValueChange={(value) => setValue("category", value)}
              >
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
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="particulars">Particulars</Label>
            <Input
              id="particulars"
              placeholder="Enter bill particulars"
              {...register("particulars", {
                required: "Particulars are required",
              })}
            />
            {errors.particulars && (
              <span className="text-sm text-destructive">
                {errors.particulars.message}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              placeholder="Enter amount"
              {...register("amount", {
                required: "Amount is required",
                min: { value: 0.01, message: "Amount must be greater than 0" },
                valueAsNumber: true,
              })}
            />
            {errors.amount && (
              <span className="text-sm text-destructive">
                {errors.amount.message}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="additionalNotes">Additional Notes (Optional)</Label>
            <Textarea
              id="additionalNotes"
              placeholder="Enter any additional notes"
              {...register("additionalNotes")}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Adding..." : "Add Bill"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
