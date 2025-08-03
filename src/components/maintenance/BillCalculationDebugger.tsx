import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { debugBillCalculations } from '@/lib/advanced-bill-calculations';
import { toast } from 'sonner';

interface BillCalculationDebuggerProps {
  societyId: string;
}

export const BillCalculationDebugger: React.FC<BillCalculationDebuggerProps> = ({ societyId }) => {
  const [flatNumber, setFlatNumber] = useState('');
  const [billDate, setBillDate] = useState(new Date().toISOString().split('T')[0]);
  const [debugResult, setDebugResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleDebugCalculation = async () => {
    if (!flatNumber.trim()) {
      toast.error('Please enter a flat number');
      return;
    }

    setLoading(true);
    try {
      const result = await debugBillCalculations(societyId, flatNumber, billDate);
      setDebugResult(result);
      toast.success('Bill calculation debug completed');
    } catch (error) {
      console.error('Debug calculation error:', error);
      toast.error('Failed to debug bill calculation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Bill Calculation Debugger</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="flatNumber">Flat Number</Label>
            <Input
              id="flatNumber"
              value={flatNumber}
              onChange={(e) => setFlatNumber(e.target.value)}
              placeholder="Enter flat number"
            />
          </div>
          <div>
            <Label htmlFor="billDate">Bill Date</Label>
            <Input
              id="billDate"
              type="date"
              value={billDate}
              onChange={(e) => setBillDate(e.target.value)}
            />
          </div>
        </div>

        <Button 
          onClick={handleDebugCalculation} 
          disabled={loading}
          className="w-full"
        >
          {loading ? 'Calculating...' : 'Debug Bill Calculation'}
        </Button>

        {debugResult && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Current Charges Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>Maintenance: ₹{debugResult.currentCharges.maintenance}</div>
                  <div>Parking: ₹{debugResult.currentCharges.parking}</div>
                  <div>Stilt: ₹{debugResult.currentCharges.stilt}</div>
                  <div>Sinking: ₹{debugResult.currentCharges.sinking}</div>
                  <div>Repairing: ₹{debugResult.currentCharges.repairing}</div>
                  <div>Fines: ₹{debugResult.currentCharges.fines}</div>
                  <div className="font-bold">Personalized Flat Charges: ₹{debugResult.currentCharges.personalizedFlatCharges}</div>
                  <div className="font-bold">Society Common Billing: ₹{debugResult.currentCharges.societyCommonBilling}</div>
                  <div className="col-span-2 font-bold border-t pt-2">
                    Total Current Charges: ₹{debugResult.currentCharges.total}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Previous Outstanding</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="font-bold">Total Outstanding: ₹{debugResult.previousOutstanding.totalOutstanding}</div>
                  <div className="text-sm">
                    Number of outstanding bills: {debugResult.previousOutstanding.bills.length}
                  </div>
                  {debugResult.previousOutstanding.bills.length > 0 && (
                    <div className="text-xs space-y-1">
                      {debugResult.previousOutstanding.bills.map((bill: any, index: number) => (
                        <div key={index} className="border-l-2 pl-2">
                          {bill.billNumber}: ₹{bill.outstandingAmount} (Due: {bill.dueDate})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Interest Calculations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div>Interest on Principal: ₹{debugResult.interestCalculations.interestAmount}</div>
                  <div>Interest Brought Forward: ₹{debugResult.interestCalculations.broughtForwardInterest}</div>
                  <div className="font-bold">Total Interest: ₹{debugResult.interestCalculations.totalInterest}</div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Final Calculation</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div>Current Charges: ₹{debugResult.totalBreakdown.currentChargesTotal}</div>
                  <div>Previous Outstanding: ₹{debugResult.totalBreakdown.previousOutstanding}</div>
                  <div>Total Interest: ₹{debugResult.totalBreakdown.totalInterest}</div>
                  <div>Dishonour Charges: ₹{debugResult.totalBreakdown.dishonourCharges}</div>
                  <div className="font-bold text-lg border-t pt-2">
                    Grand Total: ₹{debugResult.totalBreakdown.grandTotal}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 