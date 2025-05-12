import React, { useState, useEffect, useImperativeHandle } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { IndianRupee } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { financeService } from '@/services/financeService';
import { toast } from '@/hooks/use-toast';

interface VendorLedgerReportProps {
  societyId: string;
  vendorName: string;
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
  'Amount': number;
  'Balance': number;
}

const VendorLedgerReport = React.forwardRef<any, VendorLedgerReportProps>(
  ({ societyId, vendorName, startDate, endDate, refreshKey = 0 }, ref) => {
    const [isLoading, setIsLoading] = useState(true);
    const [transactions, setTransactions] = useState<TransactionWithBalance[]>([]);
    const [totalExpense, setTotalExpense] = useState(0);

    useEffect(() => {
      if (!societyId || !vendorName || !startDate || !endDate) return;
      
      const fetchLedgerData = async () => {
        setIsLoading(true);
        try {
          const data = await financeService.getVendorLedger(
            societyId,
            vendorName,
            startDate,
            endDate
          );
          
          setTransactions(data);
          
          // Calculate total expense
          let expenseTotal = 0;
          
          data.forEach((transaction: TransactionWithBalance) => {
            expenseTotal += transaction.amount;
          });
          
          setTotalExpense(expenseTotal);
        } catch (error) {
          console.error('Error fetching vendor ledger data:', error);
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to load vendor ledger data",
          });
        } finally {
          setIsLoading(false);
        }
      };
      
      fetchLedgerData();
    }, [societyId, vendorName, startDate, endDate, refreshKey]);

    // Expose getReportData for parent PDF export
    useImperativeHandle(ref, () => ({
      getReportData: () => ({
        columns: [
          { header: 'Date', accessor: 'date' },
          { header: 'Description', accessor: 'description' },
          { header: 'Category', accessor: 'category' },
          { header: 'Payment Method', accessor: 'payment_method' },
          { header: 'Reference', accessor: 'reference_number' },
          { header: 'Amount', accessor: 'amount' },
          { header: 'Balance', accessor: 'balance' },
        ],
        data: transactions.map(txn => ({
          date: new Date(txn.transaction_date).toLocaleDateString(),
          description: txn.description,
          category: txn.category,
          payment_method: txn.payment_method || '-',
          reference_number: txn.reference_number || '-',
          amount: txn.amount.toFixed(2),
          balance: Math.abs(txn.balance).toFixed(2),
        })),
      }),
    }), [transactions]);

    // Prepare data for CSV export
    const prepareExportData = (): ExportDataFormat[] => {
      return transactions.map(transaction => ({
        'Date': new Date(transaction.transaction_date).toLocaleDateString(),
        'Description': transaction.description,
        'Category': transaction.category,
        'Payment Method': transaction.payment_method || '-',
        'Reference': transaction.reference_number || '-',
        'Amount': transaction.amount,
        'Balance': transaction.balance
      }));
    };

    return (
      <div className="space-y-4">
        <div className="flex justify-between mb-4">
          <h3 className="font-medium">Vendor: {vendorName}</h3>
          <CsvExporter
            data={transactions}
            filename={`vendor_${vendorName.replace(/\s+/g, '_').toLowerCase()}_ledger_report`}
            buttonText="Export Report"
            onBeforeExport={prepareExportData}
            disabled={isLoading || transactions.length === 0}
          />
        </div>
        
        <Card className="p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Payments to Vendor</p>
              <div className="flex items-center text-xl font-medium text-destructive">
                <IndianRupee className="h-5 w-5" />
                {totalExpense.toFixed(2)}
              </div>
            </div>
            
            <div>
              <p className="text-sm text-muted-foreground">Number of Transactions</p>
              <div className="text-xl font-medium">
                {transactions.length}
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
            No transactions available for this vendor in the selected period.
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
                  <TableHead className="text-right">Amount</TableHead>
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
                      <div className="flex items-center justify-end text-destructive">
                        <IndianRupee className="h-4 w-4 mr-1" />
                        {transaction.amount.toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end text-destructive">
                        <IndianRupee className="h-4 w-4 mr-1" />
                        {Math.abs(transaction.balance).toFixed(2)}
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
  }
);

VendorLedgerReport.displayName = 'VendorLedgerReport';
export default VendorLedgerReport;
