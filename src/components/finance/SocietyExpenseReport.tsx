import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { IndianRupee } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';

interface SocietyExpenseProps {
  societyId: string;
  startDate?: string;
  endDate?: string;
  refreshKey?: number; // Added refreshKey prop
}

interface ExpenseRecord {
  date: string;
  description: string;
  credit: number;
  debit: number;
  balance: number;
  transaction_id: string;
}

// Define the export data format
interface ExportDataFormat {
  Date: string;
  Description: string;
  Credit: number;
  Debit: number;
  'Current Balance': number;
}

const SocietyExpenseReport = ({ societyId, startDate, endDate, refreshKey = 0 }: SocietyExpenseProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);

  useEffect(() => {
    if (!societyId) return;
    
    const fetchExpenses = async () => {
      setIsLoading(true);
      try {
        // Fetch transactions
        let query = supabase
          .from('transactions')
          .select('id, amount, type, description, transaction_date, created_at')
          .eq('society_id', societyId)
          .order('transaction_date', { ascending: false });
          
        // Apply date filters if provided
        if (startDate) {
          query = query.gte('transaction_date', startDate);
        }
        if (endDate) {
          query = query.lte('transaction_date', endDate);
        }
        
        const { data, error } = await query;
        
        if (error) {
          console.error('Error fetching expenses:', error);
          setIsLoading(false);
          return;
        }
        
        // Calculate running balance
        let balance = 0;
        const formattedExpenses: ExpenseRecord[] = data
          .sort((a, b) => new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime())
          .map(transaction => {
            const credit = transaction.type === 'income' ? transaction.amount : 0;
            const debit = transaction.type === 'expense' ? transaction.amount : 0;
            balance = balance + credit - debit;
            
            return {
              date: new Date(transaction.transaction_date).toLocaleDateString(),
              description: transaction.description,
              credit,
              debit,
              balance,
              transaction_id: transaction.id
            };
          });
        
        setExpenses(formattedExpenses);
      } catch (error) {
        console.error('Error in expense calculation:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchExpenses();
  }, [societyId, startDate, endDate, refreshKey]); // Added refreshKey dependency
  
  // Prepare data for CSV export - update the return type
  const prepareExportData = (): ExportDataFormat[] => {
    return expenses.map(exp => ({
      Date: exp.date,
      Description: exp.description,
      Credit: exp.credit,
      Debit: exp.debit,
      'Current Balance': exp.balance
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <CsvExporter
          data={expenses}
          filename="society_expense_report"
          buttonText="Export Report"
          onBeforeExport={prepareExportData}
          disabled={isLoading || expenses.length === 0}
        />
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      ) : expenses.length === 0 ? (
        <div className="text-center p-8 text-muted-foreground">
          No expense data available for the selected period.
        </div>
      ) : (
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Credit</TableHead>
                <TableHead className="text-right">Debit</TableHead>
                <TableHead className="text-right">Current Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.transaction_id}>
                  <TableCell>{expense.date}</TableCell>
                  <TableCell>{expense.description}</TableCell>
                  <TableCell className="text-right text-green-500">
                    {expense.credit > 0 && (
                      <div className="flex items-center justify-end">
                        <IndianRupee className="h-4 w-4 mr-1" />
                        {expense.credit.toFixed(2)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-destructive">
                    {expense.debit > 0 && (
                      <div className="flex items-center justify-end">
                        <IndianRupee className="h-4 w-4 mr-1" />
                        {expense.debit.toFixed(2)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className={`text-right ${expense.balance >= 0 ? 'text-green-500' : 'text-destructive'}`}>
                    <div className="flex items-center justify-end">
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {expense.balance.toFixed(2)}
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

export default SocietyExpenseReport;
