import React, { useState, useEffect, useImperativeHandle } from 'react';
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

const FlatOwnerLedgerReport = React.forwardRef<any, FlatOwnerLedgerReportProps>(
  ({ societyId, flatNumber, startDate, endDate, refreshKey = 0 }, ref) => {
    const [isLoading, setIsLoading] = useState(true);
    const [ledgerRows, setLedgerRows] = useState<any[]>([]);
    const [paymentsSum, setPaymentsSum] = useState(0);
    const [chargesSum, setChargesSum] = useState(0);

    useEffect(() => {
      if (!societyId || !flatNumber || !startDate || !endDate) return;

      const fetchData = async () => {
        setIsLoading(true);
        try {
          // Fetch Total Payments from collection_report
          const paymentsRes = await fetch(`/api/collection_report?societyId=${societyId}&flatNumber=${flatNumber}&startDate=${startDate}&endDate=${endDate}`);
          const paymentsData = await paymentsRes.json();
          const paymentsRows = (paymentsData || []).map((item: any) => ({
            date: item.date,
            type: item.collection_type,
            description: item.description,
            totalPayments: Number(item.amount) || 0,
            totalCharges: 0,
          }));

          // Fetch Total Charges from maintenance_bills
          const chargesRes = await fetch(`/api/maintenance_bills?societyId=${societyId}&flatNumber=${flatNumber}&startDate=${startDate}&endDate=${endDate}`);
          const chargesData = await chargesRes.json();
          const chargesRows = (chargesData || []).map((item: any) => ({
            date: item.date,
            type: item.category, // Use category as type for charges
            description: item.description,
            totalPayments: 0,
            totalCharges: Number(item.amount) || 0,
          }));

          // Merge all rows and sort by date
          const allRows = [...paymentsRows, ...chargesRows].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

          // Calculate running net balance
          let netBalance = 0;
          const ledgerWithBalance = allRows.map(row => {
            netBalance += row.totalPayments - row.totalCharges;
            return {
              ...row,
              netBalance: netBalance
            };
          });

          setLedgerRows(ledgerWithBalance);
          setPaymentsSum(paymentsRows.reduce((sum: number, p: any) => sum + p.totalPayments, 0));
          setChargesSum(chargesRows.reduce((sum: number, c: any) => sum + c.totalCharges, 0));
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

      fetchData();
    }, [societyId, flatNumber, startDate, endDate, refreshKey]);

    // Expose getReportData for parent PDF export
    useImperativeHandle(ref, () => ({
      getReportData: () => ({
        columns: [
          { header: 'Date', accessor: 'date' },
          { header: 'Type', accessor: 'type' },
          { header: 'Description', accessor: 'description' },
          { header: 'Total Payments', accessor: 'totalPayments' },
          { header: 'Total Charges', accessor: 'totalCharges' },
          { header: 'Net Balance', accessor: 'netBalance' },
        ],
        data: ledgerRows.map(row => ({
          date: new Date(row.date).toLocaleDateString(),
          type: row.type,
          description: row.description,
          totalPayments: row.totalPayments ? row.totalPayments.toFixed(2) : '',
          totalCharges: row.totalCharges ? row.totalCharges.toFixed(2) : '',
          netBalance: row.netBalance?.toFixed(2),
        })),
      }),
    }), [ledgerRows]);

    return (
      <div className="space-y-4">
        <div className="flex justify-between mb-4">
          <h3 className="font-medium">Flat: {flatNumber}</h3>
        </div>
        <Card className="p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Payments</p>
              <div className="flex items-center text-xl font-medium text-green-600">
                <IndianRupee className="h-5 w-5" />
                {paymentsSum.toFixed(2)}
              </div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Charges</p>
              <div className="flex items-center text-xl font-medium text-destructive">
                <IndianRupee className="h-5 w-5" />
                {chargesSum.toFixed(2)}
              </div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Net Balance</p>
              <div className={`flex items-center text-xl font-medium ${paymentsSum - chargesSum >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                <IndianRupee className="h-5 w-5" />
                {(paymentsSum - chargesSum).toFixed(2)}
              </div>
            </div>
          </div>
        </Card>
        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          </div>
        ) : (
          <div>
            <h4 className="font-semibold mb-2">Ledger</h4>
            <div className="border rounded-md overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Total Payments</TableHead>
                    <TableHead className="text-right">Total Charges</TableHead>
                    <TableHead className="text-right">Net Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ledgerRows.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{new Date(row.date).toLocaleDateString()}</TableCell>
                      <TableCell>{row.type}</TableCell>
                      <TableCell>{row.description}</TableCell>
                      <TableCell className="text-right text-green-600">
                        {row.totalPayments ? (
                          <>
                            <IndianRupee className="h-4 w-4 mr-1 inline" />
                            {Number(row.totalPayments).toFixed(2)}
                          </>
                        ) : ''}
                      </TableCell>
                      <TableCell className="text-right text-destructive">
                        {row.totalCharges ? (
                          <>
                            <IndianRupee className="h-4 w-4 mr-1 inline" />
                            {Number(row.totalCharges).toFixed(2)}
                          </>
                        ) : ''}
                      </TableCell>
                      <TableCell className={`text-right ${row.netBalance >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                        <IndianRupee className="h-4 w-4 mr-1 inline" />
                        {Number(row.netBalance).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </div>
    );
  }
);

FlatOwnerLedgerReport.displayName = 'FlatOwnerLedgerReport';
export default FlatOwnerLedgerReport;
