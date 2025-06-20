import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Calculator } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import type { CheckedState } from '@radix-ui/react-checkbox';

interface AutoGenerateBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  members: any[];
  onSuccess?: () => void;
}

export default function AutoGenerateBillDialog({
  open,
  onOpenChange,
  societyId,
  members,
  onSuccess
}: AutoGenerateBillDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Get current date and set defaults
  const today = new Date();
  const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const nextMonthLastDay = new Date(today.getFullYear(), today.getMonth() + 2, 0);
  
  const [billDate, setBillDate] = useState(lastDayOfMonth.toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(nextMonthLastDay.toISOString().split('T')[0]);
  const [billPrefix, setBillPrefix] = useState('MB');
  const [scheduleMonthly, setScheduleMonthly] = useState(false);

  const parseCustomChargesValue = (value: unknown): number => {
    if (typeof value === 'number') {
      return isNaN(value) ? 0 : value;
    }
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  };

  const generateBills = async () => {
    if (!user || !societyId) return;

    setIsGenerating(true);
    try {
      // Fetch society charges
      const { data: societyCharges, error: chargesError } = await supabase
        .from('society_charges')
        .select('*')
        .eq('society_id', societyId)
        .single();

      if (chargesError) {
        throw new Error('Failed to fetch society charges: ' + chargesError.message);
      }

      if (!societyCharges) {
        throw new Error('No society charges configured for this society');
      }

      const billsToInsert = [];
      let billCounter = 1;

      // Generate bills for each member
      for (const member of members) {
        if (member.status !== 'active') continue;

        const billNumber = `${billPrefix}-${new Date(billDate).getFullYear()}-${String(billCounter).padStart(4, '0')}`;
        
        // Calculate maintenance charge based on flat area and sqft rate
        const flatArea = member.flat_area_sqft || 0;
        const sqftRate = societyCharges.sqft_rate || 0;
        const baseMaintenanceCharge = flatArea * sqftRate;
        
        // Add other charges
        const parkingCharge = (member.four_wheelers || 0) * (societyCharges.parking_charge || 0) + 
                             (member.two_wheelers || 0) * ((societyCharges.parking_charge || 0) * 0.5);
        const stiltCharge = member.stilt ? (societyCharges.stilt_charge || 0) : 0;
        const fineCharge = societyCharges.fine_charge || 0;
        const outstandingCharge = member.outstanding ? (societyCharges.outstanding_charge || 0) : 0;

        // Add custom charges from the society_charges custom_charges field
        let customChargesTotal = 0;
        if (societyCharges.custom_charges && typeof societyCharges.custom_charges === 'object') {
          const customCharges = societyCharges.custom_charges as Record<string, unknown>;
          customChargesTotal = Object.values(customCharges).reduce((sum: number, value: unknown): number => {
            return sum + parseCustomChargesValue(value);
          }, 0);
        }

        const totalAmount = baseMaintenanceCharge + parkingCharge + stiltCharge + fineCharge + outstandingCharge + customChargesTotal;

        // Create separate bills for different categories
        const billCategories = [
          {
            category: 'Maintenance Charge',
            particulars: `Flat maintenance (${flatArea} sq.ft @ ₹${sqftRate}/sq.ft)`,
            amount: baseMaintenanceCharge
          }
        ];

        if (parkingCharge > 0) {
          billCategories.push({
            category: 'Parking Charges',
            particulars: `${member.four_wheelers || 0} four-wheeler(s), ${member.two_wheelers || 0} two-wheeler(s)`,
            amount: parkingCharge
          });
        }

        if (stiltCharge > 0) {
          billCategories.push({
            category: 'Stilt Parking',
            particulars: 'Stilt parking charges',
            amount: stiltCharge
          });
        }

        if (fineCharge > 0) {
          billCategories.push({
            category: 'Fine/Penalty',
            particulars: 'Outstanding fines',
            amount: fineCharge
          });
        }

        if (outstandingCharge > 0) {
          billCategories.push({
            category: 'Outstanding',
            particulars: 'Previous outstanding amount',
            amount: outstandingCharge
          });
        }

        // Add custom charges as separate bills
        if (societyCharges.custom_charges && typeof societyCharges.custom_charges === 'object') {
          const customCharges = societyCharges.custom_charges as Record<string, unknown>;
          Object.entries(customCharges).forEach(([key, value]) => {
            const numValue = parseCustomChargesValue(value);
            if (numValue > 0) {
              billCategories.push({
                category: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                particulars: `Custom charge: ${key.replace(/_/g, ' ')}`,
                amount: numValue
              });
            }
          });
        }

        // Create bills for each category
        for (const billCategory of billCategories) {
          if (billCategory.amount > 0) {
            billsToInsert.push({
              society_id: societyId,
              flat_number: member.flat_number,
              bill_number: `${billNumber}-${billCategory.category.replace(/\s+/g, '').substring(0, 3).toUpperCase()}`,
              amount: billCategory.amount,
              bill_date: billDate,
              due_date: dueDate,
              category: billCategory.category,
              particulars: billCategory.particulars,
              description: `Auto-generated bill for ${member.flat_owner_name || member.tenant_name || 'Flat ' + member.flat_number}`,
              created_by: user.id,
              status: 'pending'
            });
          }
        }

        billCounter++;
      }

      if (billsToInsert.length === 0) {
        throw new Error('No bills to generate. Please check society charges configuration.');
      }

      // Insert all bills
      const { error: insertError } = await supabase
        .from('maintenance_bills')
        .insert(billsToInsert);

      if (insertError) {
        throw new Error('Failed to generate bills: ' + insertError.message);
      }

      // If monthly generation is enabled, set up the schedule
      if (scheduleMonthly) {
        const { error: scheduleError } = await supabase
          .from('society_charges')
          .update({
            custom_charges: {
              ...societyCharges.custom_charges,
              monthly_auto_generation: true,
              bill_prefix: billPrefix,
              last_generation_date: billDate
            }
          })
          .eq('society_id', societyId);

        if (scheduleError) {
          console.error('Failed to save monthly schedule:', scheduleError);
          toast({
            title: 'Warning',
            description: 'Bills generated successfully, but monthly schedule could not be saved.',
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Success',
            description: `Generated ${billsToInsert.length} maintenance bills successfully and enabled monthly auto-generation`,
          });
        }
      } else {
        toast({
          title: 'Success',
          description: `Generated ${billsToInsert.length} maintenance bills successfully`,
        });
      }

      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error generating bills:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to generate bills',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleScheduleMonthlyChange = (checked: CheckedState) => {
    setScheduleMonthly(checked === true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Auto Generate Maintenance Bills
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="billDate">Bill Date</Label>
              <Input
                id="billDate"
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="dueDate">Due Date</Label>
              <Input
                id="dueDate"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="billPrefix">Bill Number Prefix</Label>
            <Input
              id="billPrefix"
              value={billPrefix}
              onChange={(e) => setBillPrefix(e.target.value)}
              placeholder="MB"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="scheduleMonthly"
              checked={scheduleMonthly}
              onCheckedChange={handleScheduleMonthlyChange}
            />
            <Label htmlFor="scheduleMonthly" className="text-sm">
              Enable automatic monthly bill generation on the last day of each month
            </Label>
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">Bills will be generated for:</h4>
            <ul className="text-sm space-y-1">
              <li>• Maintenance charges (based on flat area × sqft rate)</li>
              <li>• Parking charges (based on vehicle count)</li>
              <li>• Stilt parking (if applicable)</li>
              <li>• Outstanding amounts (if any)</li>
              <li>• Fines/penalties (if configured)</li>
              <li>• Custom charge categories (if any)</li>
            </ul>
            <p className="text-sm text-muted-foreground mt-2">
              Total active members: {members.filter(m => m.status === 'active').length}
            </p>
            {scheduleMonthly && (
              <p className="text-sm text-blue-600 mt-2">
                ⏰ Bills will be automatically generated on the last day of each month
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={isGenerating}
            >
              Cancel
            </Button>
            <Button 
              onClick={generateBills}
              disabled={isGenerating || !billDate || !dueDate}
            >
              {isGenerating ? 'Generating...' : 'Generate Bills'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
