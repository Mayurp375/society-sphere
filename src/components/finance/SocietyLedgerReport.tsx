import React, { useState, useEffect, useImperativeHandle } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { IndianRupee } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface SocietyLedgerReportProps {
  societyId: string;
  startDate: string;
  endDate: string;
  refreshKey?: number;
}

interface FinanceInOut {
  id: string;
  date: string;
  description: string;
  category: string;
  total_income: number;
  total_expenses: number;
  net_balance: number;
}

interface ExportDataFormat {
  'Date': string;
  'Description': string;
  'Category': string;
  'Credit': number | string;
  'Debit': number | string;
  'Net Balance': number;
}

const SocietyLedgerReport = React.forwardRef<any, SocietyLedgerReportProps>((props, ref) => {
  const { societyId, startDate, endDate, refreshKey = 0 } = props;
  const [isLoading, setIsLoading] = useState(true);
  const [rows, setRows] = useState<FinanceInOut[]>([]);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);

  useEffect(() => {
    if (!societyId || !startDate || !endDate) return;

    const fetchLedgerData = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('finance_in_out')
          .select('*')
          .eq('society_id', societyId)
          .gte('date', startDate)
          .lte('date', endDate)
          .order('date', { ascending: true });

        if (error) throw error;

        const formattedData = (data || []).map((row) => ({
          id: row.id.toString(),
          date: row.date,
          description: row.description,
          category: row.category,
          total_income: row.amount > 0 ? row.amount : 0,
          total_expenses: row.amount < 0 ? Math.abs(row.amount) : 0,
          net_balance: row.amount,
        }));

        setRows(formattedData);

        // Calculate totals
        let incomeTotal = 0;
        let expenseTotal = 0;
        formattedData.forEach((row) => {
          incomeTotal += row.total_income || 0;
          expenseTotal += row.total_expenses || 0;
        });
        setTotalIncome(incomeTotal);
        setTotalExpense(expenseTotal);
      } catch (error) {
        console.error('Error fetching ledger data:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load ledger data",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchLedgerData();
  }, [societyId, startDate, endDate, refreshKey]);

  // Prepare data for CSV export
  const prepareExportData = (): ExportDataFormat[] => {
    return rows.map(row => ({
      'Date': new Date(row.date).toLocaleDateString(),
      'Description': row.description,
      'Category': row.category,
      'Credit': row.total_income,
      'Debit': row.total_expenses,
      'Net Balance': row.net_balance,
    }));
  };

  // Expose getReportData for parent PDF export
  useImperativeHandle(ref, () => ({
    getReportData: () => ({
      columns: [
        { header: 'Date', accessor: 'date' },
        { header: 'Description', accessor: 'description' },
        { header: 'Category', accessor: 'category' },
        { header: 'Credit', accessor: 'total_income' },
        { header: 'Debit', accessor: 'total_expenses' },
        { header: 'Net Balance', accessor: 'net_balance' },
      ],
      data: rows.map(row => ({
        date: new Date(row.date).toLocaleDateString(),
        description: row.description,
        category: row.category,
        total_income: row.total_income?.toFixed(2),
        total_expenses: row.total_expenses?.toFixed(2),
        net_balance: row.net_balance?.toFixed(2),
      })),
    }),
  }), [rows]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <CsvExporter
          data={rows}
          filename="society_ledger_report"
          buttonText="Export Report"
          onBeforeExport={prepareExportData}
          disabled={isLoading || rows.length === 0}
        />
      </div>

      <Card className="p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Credit</p>
            <div className="flex items-center text-xl font-medium text-green-600">
              <IndianRupee className="h-5 w-5" />
              {totalIncome.toFixed(2)}
            </div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Debit</p>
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
      ) : rows.length === 0 ? (
        <div className="text-center p-8 text-muted-foreground">
          No transactions available for the selected period.
        </div>
      ) : (
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Credit</TableHead>
                <TableHead className="text-right">Debit</TableHead>
                <TableHead className="text-right">Net Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{new Date(row.date).toLocaleDateString()}</TableCell>
                  <TableCell>{row.description}</TableCell>
                  <TableCell>{row.category}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end text-green-600">
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {row.total_income?.toFixed(2)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end text-destructive">
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {row.total_expenses?.toFixed(2)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className={`flex items-center justify-end ${row.net_balance >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {row.net_balance?.toFixed(2)}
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
});

SocietyLedgerReport.displayName = 'SocietyLedgerReport';
export default SocietyLedgerReport;
