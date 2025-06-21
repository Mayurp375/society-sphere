
import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader } from 'lucide-react';

// Use a flexible type that matches what SocietiesPage expects
type SocietyChargesRecord = Record<string, number>;

interface ChargesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  charges: SocietyChargesRecord;
  onSave: (charges: SocietyChargesRecord, chargePatterns: Record<string, boolean>) => Promise<void>;
  isLoading: boolean;
  chargePatterns?: Record<string, boolean>;
}

const chargesSchema = z.record(z.string(), z.number().min(0, "Amount must be positive"));

const ChargesDialog = ({ isOpen, onClose, charges, onSave, isLoading, chargePatterns = {} }: ChargesDialogProps) => {
  const [patterns, setPatterns] = React.useState<Record<string, boolean>>(chargePatterns);
  
  const form = useForm<SocietyChargesRecord>({
    resolver: zodResolver(chargesSchema),
    defaultValues: charges,
  });

  React.useEffect(() => {
    if (isOpen) {
      form.reset(charges);
      setPatterns(chargePatterns);
    }
  }, [isOpen, charges, chargePatterns, form]);

  const handleSubmit = async (data: SocietyChargesRecord) => {
    await onSave(data, patterns);
  };

  const formatLabel = (key: string) => {
    if (key === 'interest_rate') {
      return 'Interest Rate (%)';
    }
    return key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const getInputType = (key: string) => {
    return key === 'interest_rate' ? 'number' : 'number';
  };

  const getPlaceholder = (key: string) => {
    return key === 'interest_rate' ? '0.00' : '0.00';
  };

  const hasSquareFeetOption = (key: string) => {
    return ['maintenance_charge', 'sinking_charge', 'repairing_charge'].includes(key);
  };

  const handlePatternChange = (key: string, checked: boolean) => {
    setPatterns(prev => ({
      ...prev,
      [key]: checked
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Edit Society Charges</DialogTitle>
          <DialogDescription>
            Update the charge amounts and calculation patterns for this society
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 max-h-96 overflow-y-auto">
              {Object.keys(charges).map((key) => (
                <div key={key} className="space-y-2">
                  <FormField
                    control={form.control}
                    name={key}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{formatLabel(key)}</FormLabel>
                        <FormControl>
                          <Input
                            type={getInputType(key)}
                            placeholder={getPlaceholder(key)}
                            step="0.01"
                            min="0"
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {hasSquareFeetOption(key) && (
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`${key}_sqft`}
                        checked={patterns[key] || false}
                        onCheckedChange={(checked) => handlePatternChange(key, checked as boolean)}
                      />
                      <label 
                        htmlFor={`${key}_sqft`} 
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Calculate per Sq.Ft (otherwise fixed amount)
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ChargesDialog;
