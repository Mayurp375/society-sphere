
import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format, parseISO } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

interface SocietyLedgerReportProps {
  societyId: string;
  startDate: string;
  endDate: string;
  refreshKey: number;
}

export const SocietyLedgerReport: React.FC<SocietyLedgerReportProps> = ({
  societyId,
  startDate,
  endDate,
  refreshKey
}) => {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [societyName, setSocietyName] = useState<string>('');

  useEffect(() => {
    const fetchSocietyName = async () => {
      try {
        const { data, error } = await supabase
          .from('societies')
          .select('name')
          .eq('id', societyId)
          .single();
          
        if (error) throw error;
        
        if (data) {
          setSocietyName(data.name);
        }
      } catch (error) {
        console.error('Error fetching society name:', error);
      }
    };

    fetchSocietyName();
  }, [societyId]);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .eq('society_id', societyId)
          .gte('transaction_date', startDate)
          .lte('transaction_date', endDate)
          .order('transaction_date', { ascending: true });
          
        if (error) throw error;
        
        setTransactions(data || []);
      } catch (error) {
        console.error('Error fetching transactions:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load transactions",
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchTransactions();
  }, [societyId, startDate, endDate, refreshKey]);

  // Calculate running balance
  const transactionsWithBalance = transactions.reduce<any[]>((acc, transaction) => {
    const previousBalance = acc.length > 0 ? acc[acc.length - 1].runningBalance : 0;
    const amountChange = transaction.type === 'income' ? transaction.amount : -transaction.amount;
    const newBalance = previousBalance + amountChange;
    
    acc.push({
      ...transaction,
      runningBalance: newBalance
    });
    
    return acc;
  }, []);

  // Download as Excel
  const handleDownload = () => {
    try {
      // Format data for export
      const exportData = transactionsWithBalance.map(t => ({
        'Date': format(parseISO(t.transaction_date), 'dd/MM/yyyy'),
        'Description': t.description,
        'Category': t.category,
        'Type': t.type,
        'Payment Method': t.payment_method || '-',
        'Reference': t.reference_number || '-',
        'Income': t.type === 'income' ? t.amount : 0,
        'Expense': t.type === 'expense' ? t.amount : 0,
        'Balance': t.runningBalance
      }));

      // Create workbook
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(exportData);
      
      // Add title rows
      XLSX.utils.sheet_add_aoa(ws, [
        [`Society Ledger Report: ${societyName}`],
        [`Period: ${format(parseISO(startDate), 'dd/MM/yyyy')} to ${format(parseISO(endDate), 'dd/MM/yyyy')}`],
        [''] // empty row
      ], { origin: 'A1' });
      
      // Set column widths
      const wscols = [
        { wch: 12 }, // Date
        { wch: 30 }, // Description
        { wch: 15 }, // Category
        { wch: 10 }, // Type
        { wch: 15 }, // Payment Method
        { wch: 15 }, // Reference
        { wch: 10 }, // Income
        { wch: 10 }, // Expense
        { wch: 10 }, // Balance
      ];
      ws['!cols'] = wscols;

      XLSX.utils.book_append_sheet(wb, ws, 'Society Ledger');
      
      // Generate Excel file and save
      const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const fileData = new Blob([excelBuffer], { type: 'application/octet-stream' });
      saveAs(fileData, `Society_Ledger_${societyName}_${startDate}_to_${endDate}.xlsx`);
      
      toast({
        title: "Success",
        description: "Report downloaded successfully",
      });
    } catch (error) {
      console.error('Error downloading report:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to download report",
      });
    }
  };

  // Calculate totals
  const totalIncome = transactionsWithBalance
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
  const totalExpense = transactionsWithBalance
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
  const netBalance = totalIncome - totalExpense;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-medium">Society Ledger: {societyName}</h3>
          <p className="text-muted-foreground text-sm">
            Period: {format(parseISO(startDate), 'dd MMM yyyy')} to {format(parseISO(endDate), 'dd MMM yyyy')}
          </p>
        </div>
        
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleDownload}
          disabled={loading || transactions.length === 0}
        >
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : transactions.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No transactions found for the selected period.
        </div>
      ) : (
        <>
          <div className="rounded-md border mb-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Income</TableHead>
                  <TableHead className="text-right">Expense</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactionsWithBalance.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      {format(parseISO(transaction.transaction_date), 'dd/MM/yyyy')}
                    </TableCell>
                    <TableCell>{transaction.description}</TableCell>
                    <TableCell>{transaction.category}</TableCell>
                    <TableCell className="text-right">
                      {transaction.type === 'income' ? `₹${transaction.amount.toFixed(2)}` : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      {transaction.type === 'expense' ? `₹${transaction.amount.toFixed(2)}` : '-'}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      ₹{transaction.runningBalance.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          
          {/* Summary */}
          <div className="flex justify-end mt-4">
            <div className="w-60 border rounded-md p-4 bg-muted/30">
              <div className="flex justify-between mb-1">
                <span>Total Income:</span>
                <span className="font-medium text-green-600">₹{totalIncome.toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-1">
                <span>Total Expense:</span>
                <span className="font-medium text-red-600">₹{totalExpense.toFixed(2)}</span>
              </div>
              <div className="border-t pt-2 mt-2 flex justify-between">
                <span className="font-medium">Net Balance:</span>
                <span className={`font-medium ${netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ₹{netBalance.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </Card>
  );
};
