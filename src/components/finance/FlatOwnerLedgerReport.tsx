
import React, { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { IndianRupee } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { financeService } from '@/services/financeService';
import { toast } from '@/hooks/use-toast';

interface FlatOwnerLedgerReportProps {
  societyId: string;
  flatNumber: string;
  startDate: string;
  endDate: string;
  refreshKey?: number;
}

interface TransactionWithBalance {
  id: string;
  transaction_date: string;
  type: 'income' | 'expense';
  description: string;
  category: string;
  payment_method: string | null;
  reference_number: string | null;
  amount: number;
  balance: number;
  metadata?: Record<string, any>;
}

// Define the export format
interface ExportDataFormat {
  'Date': string;
  'Description': string;
  'Category': string;
  'Payment Method': string;
  'Reference': string;
  'Income': number | string;
  'Expense': number | string;
  'Balance': number;
}

const FlatOwnerLedgerReport = ({ societyId, flatNumber, startDate, endDate, refreshKey = 0 }: FlatOwnerLedgerReportProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactions] = useState<TransactionWithBalance[]>([]);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  
  useEffect(() => {
    if (!societyId || !flatNumber || !startDate || !endDate) return;
    
    const fetchLedgerData = async () => {
      setIsLoading(true);
      try {
        const data = await financeService.getFlatOwnerLedger(
          societyId,
          flatNumber,
          startDate,
          endDate
        );
        
        setTransactions(data);
        
        // Calculate totals
        let incomeTotal = 0;
        let expenseTotal = 0;
        
        data.forEach((transaction: TransactionWithBalance) => {
          if (transaction.type === 'income') {
            incomeTotal += transaction.amount;
          } else {
            expenseTotal += transaction.amount;
          }
        });
        
        setTotalIncome(incomeTotal);
        setTotalExpense(expenseTotal);
      } catch (error) {
        console.error('Error fetching flat owner ledger data:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load flat owner ledger data",
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchLedgerData();
  }, [societyId, flatNumber, startDate, endDate, refreshKey]);
  
  // Prepare data for CSV export
  const prepareExportData = (): ExportDataFormat[] => {
    return transactions.map(transaction => ({
      'Date': new Date(transaction.transaction_date).toLocaleDateString(),
      'Description': transaction.description,
      'Category': transaction.category,
      'Payment Method': transaction.payment_method || '-',
      'Reference': transaction.reference_number || '-',
      'Income': transaction.type === 'income' ? transaction.amount : '',
      'Expense': transaction.type === 'expense' ? transaction.amount : '',
      'Balance': transaction.balance
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between mb-4">
        <h3 className="font-medium">Flat: {flatNumber}</h3>
        <CsvExporter
          data={transactions}
          filename={`flat_${flatNumber}_ledger_report`}
          buttonText="Export Report"
          onBeforeExport={prepareExportData}
          disabled={isLoading || transactions.length === 0}
        />
      </div>
      
      <Card className="p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Total Payments</p>
            <div className="flex items-center text-xl font-medium text-green-600">
              <IndianRupee className="h-5 w-5" />
              {totalIncome.toFixed(2)}
            </div>
          </div>
          
          <div>
            <p className="text-sm text-muted-foreground">Total Charges</p>
            <div className="flex items-center text-xl font-medium text-destructive">
              <IndianRupee className="h-5 w-5" />
              {totalExpense.toFixed(2)}
            </div>
          </div>
          
          <div>
            <p className="text-sm text-muted-foreground">Net Balance</p>
            <div className={`flex items-center text-xl font-medium ${totalIncome - totalExpense >= 0 ? 'text-green-600' : 'text-destructive'}`}>
              <IndianRupee className="h-5 w-5" />
              {(totalIncome - totalExpense).toFixed(2)}
            </div>
          </div>
        </div>
      </Card>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      ) : transactions.length === 0 ? (
        <div className="text-center p-8 text-muted-foreground">
          No transactions available for this flat owner in the selected period.
        </div>
      ) : (
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="text-right">Payments</TableHead>
                <TableHead className="text-right">Charges</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>{new Date(transaction.transaction_date).toLocaleDateString()}</TableCell>
                  <TableCell>{transaction.description}</TableCell>
                  <TableCell>{transaction.category}</TableCell>
                  <TableCell>{transaction.payment_method || '-'}</TableCell>
                  <TableCell>{transaction.reference_number || '-'}</TableCell>
                  <TableCell className="text-right">
                    {transaction.type === 'income' && (
                      <div className="flex items-center justify-end text-green-600">
                        <IndianRupee className="h-4 w-4 mr-1" />
                        {transaction.amount.toFixed(2)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {transaction.type === 'expense' && (
                      <div className="flex items-center justify-end text-destructive">
                        <IndianRupee className="h-4 w-4 mr-1" />
                        {transaction.amount.toFixed(2)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className={`flex items-center justify-end ${transaction.balance >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {transaction.balance.toFixed(2)}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default FlatOwnerLedgerReport;
