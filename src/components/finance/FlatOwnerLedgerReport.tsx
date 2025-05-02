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

interface FlatOwnerLedgerReportProps {
  societyId: string;
  flatNumber: string;
  startDate: string;
  endDate: string;
  refreshKey: number;
}

export const FlatOwnerLedgerReport: React.FC<FlatOwnerLedgerReportProps> = ({
  societyId,
  flatNumber,
  startDate,
  endDate,
  refreshKey
}) => {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [societyName, setSocietyName] = useState<string>('');
  const [flatOwnerName, setFlatOwnerName] = useState<string>('');

  // Fetch society and flat owner details
  useEffect(() => {
    const fetchDetails = async () => {
      try {
        // Get society name
        const { data: societyData, error: societyError } = await supabase
          .from('societies')
          .select('name')
          .eq('id', societyId)
          .single();
          
        if (societyError) throw societyError;
        
        if (societyData) {
          setSocietyName(societyData.name);
        }
        
        // Get flat owner name
        const { data: memberData, error: memberError } = await supabase
          .from('society_members')
          .select('flat_owner_name')
          .eq('society_id', societyId)
          .eq('flat_number', flatNumber)
          .single();
          
        if (memberError && memberError.code !== 'PGRST116') { // PGRST116 is "not found"
          throw memberError;
        }
        
        if (memberData) {
          setFlatOwnerName(memberData.flat_owner_name || 'Unknown');
        }
      } catch (error) {
        console.error('Error fetching details:', error);
      }
    };

    fetchDetails();
  }, [societyId, flatNumber]);

  // Fetch transactions related to this flat owner
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        
        // First get collections (income transactions with metadata.flat_number = flatNumber)
        const { data: collectionsData, error: collectionsError } = await supabase
          .from('transactions')
          .select('*')
          .eq('society_id', societyId)
          .eq('type', 'income')
          .eq('category', 'collection')
          .gte('transaction_date', startDate)
          .lte('transaction_date', endDate)
          .filter('metadata->flat_number', 'eq', flatNumber);
          
        if (collectionsError) throw collectionsError;
        
        // Get other transactions related to this flat (could be maintenance charges, etc.)
        // This would depend on your data model, but as an example:
        const { data: otherTransactionsData, error: otherTransactionsError } = await supabase
          .from('transactions')
          .select('*')
          .eq('society_id', societyId)
          .gte('transaction_date', startDate)
          .lte('transaction_date', endDate)
          .filter('metadata->related_flat', 'eq', flatNumber);
          
        if (otherTransactionsError) throw otherTransactionsError;
        
        // Combine all transactions
        const allTransactions = [
          ...(collectionsData || []),
          ...(otherTransactionsData || [])
        ];
        
        // Sort by date
        allTransactions.sort((a, b) => 
          new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime()
        );
        
        setTransactions(allTransactions);
      } catch (error) {
        console.error('Error fetching transactions:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load flat owner transactions",
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchTransactions();
  }, [societyId, flatNumber, startDate, endDate, refreshKey]);

  // Calculate running balance for the flat owner
  const transactionsWithBalance = transactions.reduce<any[]>((acc, transaction) => {
    // For flat owners, collections are outgoing (debits)
    // Other transactions specific to them might be incoming (credits)
    // Adjust the logic based on your specific business rules
    
    const previousBalance = acc.length > 0 ? acc[acc.length - 1].runningBalance : 0;
    let amountChange = 0;
    
    if (transaction.category === 'collection') {
      // Collections are payments made by flat owners (reducing their dues)
      amountChange = transaction.amount;
    } else {
      // Other transactions might be charges to the flat owner (increasing their dues)
      // Adjust this based on your business logic
      amountChange = -transaction.amount;
    }
    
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
        'Payment': t.category === 'collection' ? t.amount : 0,
        'Charge': t.category !== 'collection' ? t.amount : 0,
        'Balance': t.runningBalance
      }));

      // Create workbook
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(exportData);
      
      // Add title rows
      XLSX.utils.sheet_add_aoa(ws, [
        [`Flat Owner Ledger: ${flatOwnerName} (${flatNumber})`],
        [`Society: ${societyName}`],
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
        { wch: 10 }, // Payment
        { wch: 10 }, // Charge
        { wch: 10 }, // Balance
      ];
      ws['!cols'] = wscols;

      XLSX.utils.book_append_sheet(wb, ws, 'Flat Owner Ledger');
      
      // Generate Excel file and save
      const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const fileData = new Blob([excelBuffer], { type: 'application/octet-stream' });
      saveAs(fileData, `Flat_Owner_Ledger_${flatNumber}_${startDate}_to_${endDate}.xlsx`);
      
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
  const totalPayments = transactionsWithBalance
    .filter(t => t.category === 'collection')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
  const totalCharges = transactionsWithBalance
    .filter(t => t.category !== 'collection')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
  const currentBalance = totalPayments - totalCharges;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-medium">Flat Owner Ledger: {flatNumber}</h3>
          <p className="text-muted-foreground text-sm">
            {flatOwnerName} | Society: {societyName}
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
          No transactions found for this flat owner in the selected period.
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
                  <TableHead className="text-right">Payment</TableHead>
                  <TableHead className="text-right">Charge</TableHead>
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
                      {transaction.category === 'collection' ? `₹${transaction.amount.toFixed(2)}` : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      {transaction.category !== 'collection' ? `₹${transaction.amount.toFixed(2)}` : '-'}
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
                <span>Total Payments:</span>
                <span className="font-medium text-green-600">₹{totalPayments.toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-1">
                <span>Total Charges:</span>
                <span className="font-medium text-red-600">₹{totalCharges.toFixed(2)}</span>
              </div>
              <div className="border-t pt-2 mt-2 flex justify-between">
                <span className="font-medium">Current Balance:</span>
                <span className={`font-medium ${currentBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ₹{currentBalance.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </Card>
  );
};
