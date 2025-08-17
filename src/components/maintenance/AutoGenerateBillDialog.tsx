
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
import { generateComprehensiveBillsForSociety } from '@/lib/advanced-bill-calculations';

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
            created_by: user.id,
            month_id: new Date().toISOString().split('T')[0].slice(0, 7),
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
      // Use the new comprehensive bill generation system
      const result = await generateComprehensiveBillsForSociety(
        societyId,
        billDate,
        dueDate,
        billPrefix,
        user.id,
        (current, total) => {
          // Progress callback - could be used to show progress
          console.log(`Generating bill ${current} of ${total}`);
        }
      );

      if (!result.success) {
        throw new Error(result.message);
      }

      // If monthly generation is enabled, set up the schedule
      if (scheduleMonthly) {
        const { data: societyCharges } = await supabase
          .from('society_charges')
          .select('custom_charges')
          .eq('society_id', societyId)
          .single();

        const { error: scheduleError } = await supabase
          .from('society_charges')
          .update({
            custom_charges: societyCharges?.custom_charges ? {
              ...societyCharges.custom_charges,
              monthly_auto_generation: true,
              bill_prefix: billPrefix,
              last_generation_date: billDate
            } : {
              monthly_auto_generation: true,
              bill_prefix: billPrefix,
              last_generation_date: billDate
            }
          })
          .eq('society_id', societyId);

        if (scheduleError) {
          console.error('Failed to save monthly schedule:', scheduleError);
        }
      }

      toast({
        title: 'Success',
        description: result.message,
      });

      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error generating comprehensive bills:', error);

      toast({
        title: 'Error',
        description: error.message || 'Failed to generate comprehensive bills',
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
            <h4 className="font-medium mb-2">Comprehensive Bills will include:</h4>
            <ul className="text-sm space-y-1">
              <li>• Current Month Charges (maintenance, parking, stilt, etc.)</li>
              <li>• Previous Outstanding Amounts</li>
              <li>• Interest @ 20% on Principal Amount</li>
              <li>• Interest Amount Brought Forward</li>
              <li>• Cheque Dishonour Charges (if any)</li>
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
