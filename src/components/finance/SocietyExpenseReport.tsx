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
import { IndianRupee, FileText } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { format } from 'date-fns';

interface SocietyExpenseProps {
  societyId: string;
  startDate?: string;
  endDate?: string;
  refreshKey?: number;
}

interface ExpenseRecord {
  date: string;
  description: string;
  category: string; // Replaced type with category
  credit: number;
  debit: number;
  balance: number;
  transaction_id: string;
}

// Define the export data format
interface ExportDataFormat {
  Date: string;
  Description: string;
  Category: string;
  Credit: number;
  Debit: number;
  'Current Balance': number;
}

const SocietyExpenseReport = ({ societyId, startDate, endDate, refreshKey = 0 }: SocietyExpenseProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);

  const renderFormattedDate = (date: string) => {
    try {
      return format(new Date(date), 'dd-MMM-yy'); // Format date as DD-MMM-YY
    } catch {
      return date; // Fallback to raw date if formatting fails
    }
  };

  useEffect(() => {
    if (!societyId) return;
    
    const fetchExpenses = async () => {
      setIsLoading(true);
      try {
        // Fetch transactions from finance_in_out table
        let query = supabase
          .from('finance_in_out')
          .select('*') 
          .eq('society_id', societyId);
          
        // Apply date filters if provided
        if (startDate) {
          query = query.gte('date', startDate);
        }
        if (endDate) {
          query = query.lte('date', endDate);
        }
        
        // Order by date ascending for proper balance calculation
        query = query.order('date', { ascending: true });
        
        const { data, error } = await query;
        
        if (error) {
          console.error('Error fetching transactions:', error);
          setIsLoading(false);
          return;
        }
        
        // Calculate running balance
        let balance = 0;
        const formattedExpenses: ExpenseRecord[] = data.map(transaction => {
          // Determine transaction type based on category
          const isIncome = ['Sales', 'Services', 'Rent Income', 'Interest', 'Commission', 'Investments', 'Misc. Income'].includes(transaction.category || '');
          
          const credit = isIncome ? transaction.amount || 0 : 0;
          const debit = !isIncome ? transaction.amount || 0 : 0;
          
          balance = balance + credit - debit;
          
          return {
            date: transaction.date ? renderFormattedDate(transaction.date) : 'N/A',
            description: transaction.description || 'No description',
            category: transaction.category || 'Uncategorized', // Use category instead of type
            credit,
            debit,
            balance,
            transaction_id: transaction.id.toString()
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
  }, [societyId, startDate, endDate, refreshKey]);
  
  // Prepare data for CSV export
  const prepareExportData = (): ExportDataFormat[] => {
    return expenses.map(exp => ({
      Date: exp.date,
      Description: exp.description,
      Category: exp.category, // Include category in export data
      Credit: exp.credit,
      Debit: exp.debit,
      'Current Balance': exp.balance
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <CsvExporter
          data={prepareExportData()}
          filename={`society_transactions_${startDate}_to_${endDate}`}
          buttonText="Export Report"
          disabled={isLoading || expenses.length === 0}
          className="flex items-center gap-2"
        />
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      ) : expenses.length === 0 ? (
        <div className="text-center p-8 text-muted-foreground">
          No transaction data available for the selected period.
        </div>
      ) : (
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead> {/* Replaced Type with Category */}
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
                  <TableCell>{expense.category}</TableCell> {/* Display transaction category */}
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
