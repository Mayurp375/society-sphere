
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

interface VendorLedgerReportProps {
  societyId: string;
  vendorName: string;
  startDate: string;
  endDate: string;
  refreshKey: number;
}

export const VendorLedgerReport: React.FC<VendorLedgerReportProps> = ({
  societyId,
  vendorName,
  startDate,
  endDate,
  refreshKey
}) => {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [societyName, setSocietyName] = useState<string>('');

  // Fetch society name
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

  // Fetch vendor transactions
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        
        // Get expense transactions where metadata.vendor_name = vendorName
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .eq('society_id', societyId)
          .eq('type', 'expense') // Typically vendors are associated with expenses
          .gte('transaction_date', startDate)
          .lte('transaction_date', endDate)
          .filter('metadata->vendor_name', 'eq', vendorName);
          
        if (error) throw error;
        
        // Sort by date
        const sortedTransactions = (data || []).sort((a, b) => 
          new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime()
        );
        
        setTransactions(sortedTransactions);
      } catch (error) {
        console.error('Error fetching vendor transactions:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load vendor transactions",
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchTransactions();
  }, [societyId, vendorName, startDate, endDate, refreshKey]);

  // Calculate running balance
  const transactionsWithBalance = transactions.reduce<any[]>((acc, transaction) => {
    const previousBalance = acc.length > 0 ? acc[acc.length - 1].runningBalance : 0;
    // For vendors, expenses are payments to them
    const newBalance = previousBalance + parseFloat(transaction.amount);
    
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
        'Payment Method': t.payment_method || '-',
        'Reference': t.reference_number || '-',
        'Amount': t.amount,
        'Running Total': t.runningBalance
      }));

      // Create workbook
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(exportData);
      
      // Add title rows
      XLSX.utils.sheet_add_aoa(ws, [
        [`Vendor Ledger: ${vendorName}`],
        [`Society: ${societyName}`],
        [`Period: ${format(parseISO(startDate), 'dd/MM/yyyy')} to ${format(parseISO(endDate), 'dd/MM/yyyy')}`],
        [''] // empty row
      ], { origin: 'A1' });
      
      // Set column widths
      const wscols = [
        { wch: 12 }, // Date
        { wch: 30 }, // Description
        { wch: 15 }, // Category
        { wch: 15 }, // Payment Method
        { wch: 15 }, // Reference
        { wch: 10 }, // Amount
        { wch: 12 }, // Running Total
      ];
      ws['!cols'] = wscols;

      XLSX.utils.book_append_sheet(wb, ws, 'Vendor Ledger');
      
      // Generate Excel file and save
      const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const fileData = new Blob([excelBuffer], { type: 'application/octet-stream' });
      saveAs(fileData, `Vendor_Ledger_${vendorName.replace(/\s+/g, '_')}_${startDate}_to_${endDate}.xlsx`);
      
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

  // Calculate total amount paid to vendor
  const totalPaid = transactions.reduce((sum, t) => sum + parseFloat(t.amount), 0);

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-medium">Vendor Ledger: {vendorName}</h3>
          <p className="text-muted-foreground text-sm">
            Society: {societyName}
          </p>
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
          No transactions found for this vendor in the selected period.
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
                  <TableHead>Payment Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Running Total</TableHead>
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
                    <TableCell>{transaction.payment_method || '-'}</TableCell>
                    <TableCell className="text-right">
                      ₹{parseFloat(transaction.amount).toFixed(2)}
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
              <div className="flex justify-between">
                <span className="font-medium">Total Paid to Vendor:</span>
                <span className="font-medium">₹{totalPaid.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </Card>
  );
};
