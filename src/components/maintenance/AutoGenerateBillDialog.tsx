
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

  const calculateInterestForOverdueBills = async () => {
    try {
      // Get society charges for interest rate
      const { data: societyCharges, error: chargesError } = await supabase
        .from('society_charges')
        .select('interest_rate')
        .eq('society_id', societyId)
        .single();

      if (chargesError || !societyCharges) {
        console.error('Failed to fetch society charges:', chargesError);
        return;
      }

      const interestRate = societyCharges.interest_rate || 0;
      if (interestRate === 0) return;

      // Get overdue maintenance bills (past due date and status not paid)
      const { data: overdueBills, error: billsError } = await supabase
        .from('maintenance_bills')
        .select('*')
        .eq('society_id', societyId)
        .lt('due_date', new Date().toISOString().split('T')[0])
        .or('status.is.null,status.neq.paid');

      if (billsError || !overdueBills) {
        console.error('Failed to fetch overdue bills:', billsError);
        return;
      }

      // Calculate interest for each overdue bill
      for (const bill of overdueBills) {
        const dueDate = new Date(bill.due_date);
        const today = new Date();
        const daysOverdue = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysOverdue > 0) {
          const dailyInterestRate = interestRate / 365 / 100; // Convert annual percentage to daily decimal
          const interestAmount = bill.amount * dailyInterestRate * daysOverdue;

          // Create interest bill
          await supabase.from('maintenance_bills').insert({
            society_id: societyId,
            flat_number: bill.flat_number,
            bill_number: `${bill.bill_number}-INT`,
            amount: interestAmount,
            bill_date: new Date().toISOString().split('T')[0],
            due_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            category: 'Interest Charge',
            particulars: `Interest on overdue amount (${daysOverdue} days @ ${interestRate}% p.a.)`,
            description: `Interest charge for overdue bill ${bill.bill_number}`,
            created_by: user?.id || '',
            status: 'pending'
          });
        }
      }
    } catch (error) {
      console.error('Error calculating interest:', error);
    }
  };

  const generateBills = async () => {
    if (!user || !societyId) return;

    setIsGenerating(true);
    try {
      // Calculate interest for existing overdue bills first
      await calculateInterestForOverdueBills();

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
      let totalMonthlyAmount = 0;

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
          customChargesTotal = Object.values(customCharges).reduce<number>((sum, value) => {
            return sum + parseCustomChargesValue(value);
          }, 0);
        }

        const totalAmount = baseMaintenanceCharge + parkingCharge + stiltCharge + fineCharge + outstandingCharge + customChargesTotal;
        totalMonthlyAmount += totalAmount;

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

      // Create finance transaction for total monthly maintenance
      const financeDueDate = new Date(billDate);
      financeDueDate.setDate(financeDueDate.getDate() + 15); // Add 15 days

      const { error: financeError } = await supabase
        .from('finance_in_out')
        .insert({
          society_id: societyId,
          amount: totalMonthlyAmount,
          description: `Monthly Maintenance Bills - ${new Date(billDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
          category: 'Maintenance Charges',
          date: billDate,
          payment_method: 'Multiple',
          reference_number: `${billPrefix}-${new Date(billDate).getFullYear()}-${String(new Date(billDate).getMonth() + 1).padStart(2, '0')}`,
          status: 'Unpaid'
        });

      if (financeError) {
        console.error('Failed to create finance transaction:', financeError);
        toast({
          title: 'Warning',
          description: 'Bills generated but finance transaction could not be created.',
          variant: 'destructive',
        });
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
            description: `Generated ${billsToInsert.length} maintenance bills, created finance transaction (₹${totalMonthlyAmount.toFixed(2)}), and enabled monthly auto-generation`,
          });
        }
      } else {
        toast({
          title: 'Success',
          description: `Generated ${billsToInsert.length} maintenance bills and created finance transaction (₹${totalMonthlyAmount.toFixed(2)})`,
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
              <li>• Interest charges for overdue bills</li>
            </ul>
            <p className="text-sm text-muted-foreground mt-2">
              Total active members: {members.filter(m => m.status === 'active').length}
            </p>
            <p className="text-sm text-blue-600 mt-2">
              💰 A finance transaction will be created for the total monthly amount with 15-day payment terms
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
