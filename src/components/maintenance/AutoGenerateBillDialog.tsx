
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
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
import { supabase } from '@/integrations/supabase/client';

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

      // Create a generation batch
      const generationMonth = new Date(billDate);
      generationMonth.setDate(1); // Set to first day of month
      const batchName = `${billPrefix}-${generationMonth.getFullYear()}-${String(generationMonth.getMonth() + 1).padStart(2, '0')}`;
      
      const { data: batch, error: batchError } = await supabase
        .from('bill_generation_batches')
        .insert({
          society_id: societyId,
          generation_month: generationMonth.toISOString().split('T')[0],
          batch_name: batchName,
          generated_by: user.id,
          status: 'in_progress'
        })
        .select()
        .single();

      if (batchError || !batch) {
        throw new Error('Failed to create generation batch: ' + batchError?.message);
      }

      const billsToInsert = [];
      const chargesData = [];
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
        const sinkingCharge = societyCharges.sinking_charge || 0;
        const repairingCharge = societyCharges.repairing_charge || 0;

        // Add custom charges from the society_charges custom_charges field
        let customChargesTotal = 0;
        let customChargesBreakdown: Record<string, number> = {};
        if (societyCharges.custom_charges && typeof societyCharges.custom_charges === 'object') {
          const customCharges = societyCharges.custom_charges as Record<string, unknown>;
          Object.entries(customCharges).forEach(([key, value]) => {
            const numValue = parseCustomChargesValue(value);
            if (numValue > 0) {
              customChargesBreakdown[key] = numValue;
              customChargesTotal += numValue;
            }
          });
        }

        const totalAmount = baseMaintenanceCharge + parkingCharge + stiltCharge + fineCharge + 
                           outstandingCharge + sinkingCharge + repairingCharge + customChargesTotal;
        
        totalMonthlyAmount += totalAmount;

        // Insert comprehensive bill record
        const billData = {
          society_id: societyId,
          member_id: member.id,
          flat_number: member.flat_number,
          wing_building_no: member.wing_building_no,
          bill_number: billNumber,
          generation_month: generationMonth.toISOString().split('T')[0],
          bill_date: billDate,
          due_date: dueDate,
          
          // Individual charge breakdown
          maintenance_charge: baseMaintenanceCharge,
          parking_charge: parkingCharge,
          stilt_charge: stiltCharge,
          sinking_charge: sinkingCharge,
          repairing_charge: repairingCharge,
          fine_charge: fineCharge,
          outstanding_amount: outstandingCharge,
          interest_amount: 0,
          custom_charges: customChargesBreakdown,
          
          total_amount: totalAmount,
          generated_by: user.id,
          generation_batch_id: batch.id,
          status: 'generated' as const
        };

        billsToInsert.push(billData);

        // Prepare detailed charge breakdown for auto_generated_bill_charges table
        if (baseMaintenanceCharge > 0) {
          chargesData.push({
            charge_type: 'maintenance',
            charge_name: `Monthly Maintenance (${flatArea} sq.ft @ ₹${sqftRate}/sq.ft)`,
            amount: baseMaintenanceCharge,
            calculation_basis: 'per_sqft',
            calculation_value: sqftRate
          });
        }

        if (parkingCharge > 0) {
          chargesData.push({
            charge_type: 'parking',
            charge_name: `Parking (${member.four_wheelers || 0} four-wheeler, ${member.two_wheelers || 0} two-wheeler)`,
            amount: parkingCharge,
            calculation_basis: 'vehicle_count',
            calculation_value: societyCharges.parking_charge
          });
        }

        if (stiltCharge > 0) {
          chargesData.push({
            charge_type: 'stilt',
            charge_name: 'Stilt Parking',
            amount: stiltCharge,
            calculation_basis: 'flat_rate',
            calculation_value: stiltCharge
          });
        }

        if (sinkingCharge > 0) {
          chargesData.push({
            charge_type: 'sinking',
            charge_name: 'Sinking Fund',
            amount: sinkingCharge,
            calculation_basis: 'flat_rate',
            calculation_value: sinkingCharge
          });
        }

        if (repairingCharge > 0) {
          chargesData.push({
            charge_type: 'repairing',
            charge_name: 'Repair & Maintenance Fund',
            amount: repairingCharge,
            calculation_basis: 'flat_rate',
            calculation_value: repairingCharge
          });
        }

        if (fineCharge > 0) {
          chargesData.push({
            charge_type: 'fine',
            charge_name: 'Fines & Penalties',
            amount: fineCharge,
            calculation_basis: 'flat_rate',
            calculation_value: fineCharge
          });
        }

        if (outstandingCharge > 0) {
          chargesData.push({
            charge_type: 'outstanding',
            charge_name: 'Outstanding Amount',
            amount: outstandingCharge,
            calculation_basis: 'flat_rate',
            calculation_value: outstandingCharge
          });
        }

        // Add custom charges
        Object.entries(customChargesBreakdown).forEach(([key, amount]) => {
          chargesData.push({
            charge_type: 'custom',
            charge_name: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            amount: amount,
            calculation_basis: 'custom',
            calculation_value: amount
          });
        });

        billCounter++;
      }

      if (billsToInsert.length === 0) {
        throw new Error('No bills to generate. Please check society charges configuration.');
      }

      // Insert all bills into auto_generated_bills table
      const { data: insertedBills, error: insertError } = await supabase
        .from('auto_generated_bills')
        .insert(billsToInsert)
        .select();

      if (insertError) {
        throw new Error('Failed to generate bills: ' + insertError.message);
      }

      // Insert detailed charge breakdown
      if (insertedBills && chargesData.length > 0) {
        const chargesWithBillIds = chargesData.map((charge, index) => ({
          ...charge,
          bill_id: insertedBills[Math.floor(index / (chargesData.length / insertedBills.length))].id
        }));

        await supabase.from('auto_generated_bill_charges').insert(chargesWithBillIds);
      }

      // Update batch status
      await supabase
        .from('bill_generation_batches')
        .update({
          status: 'completed',
          total_bills_generated: billsToInsert.length,
          total_amount: totalMonthlyAmount,
          completed_at: new Date().toISOString()
        })
        .eq('id', batch.id);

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
          reference_number: batchName
        });

      if (financeError) {
        console.error('Failed to create finance transaction:', financeError);
      }

      // If monthly generation is enabled, set up the schedule
      if (scheduleMonthly) {
        const existingCustomCharges = societyCharges.custom_charges || {};
        const safeCustomCharges = typeof existingCustomCharges === 'object' && existingCustomCharges !== null ? existingCustomCharges : {};
        const updatedCustomCharges = {
          ...safeCustomCharges,
          monthly_auto_generation: true,
          bill_prefix: billPrefix,
          last_generation_date: billDate
        };
        
        const { error: scheduleError } = await supabase
          .from('society_charges')
          .update({
            custom_charges: updatedCustomCharges
          })
          .eq('society_id', societyId);

        if (scheduleError) {
          console.error('Failed to save monthly schedule:', scheduleError);
        }
      }

      toast({
        title: 'Success',
        description: `Generated ${billsToInsert.length} comprehensive maintenance bills with detailed charge breakdown (₹${totalMonthlyAmount.toFixed(2)})`,
      });

      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error generating bills:', error);

      // Update batch status to failed if batch was created
      try {
        await supabase
          .from('bill_generation_batches')
          .update({
            status: 'failed',
            error_message: error.message,
            completed_at: new Date().toISOString()
          })
          .eq('society_id', societyId)
          .eq('status', 'in_progress');
      } catch (batchUpdateError) {
        console.error('Failed to update batch status:', batchUpdateError);
      }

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
