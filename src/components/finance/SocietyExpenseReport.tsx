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
import { IndianRupee, FileText, Pencil, Trash2 } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { format } from 'date-fns';
import { formatDate } from '@/lib/utils';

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
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editExpense, setEditExpense] = useState<ExpenseRecord | null>(null);
  const [editFields, setEditFields] = useState<{ description: string; category: string; amount: number }>({
    description: '',
    category: '',
    amount: 0,
  });
  const [editLoading, setEditLoading] = useState(false);
  const [refreshExpenses, setRefreshExpenses] = useState(0);
  const [societyInfo, setSocietyInfo] = useState<{ name: string; address: string } | null>(null);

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
  }, [societyId, startDate, endDate, refreshKey, refreshExpenses]);

  // Fetch society info for CSV header
  useEffect(() => {
    const fetchSocietyInfo = async () => {
      if (!societyId) {
        setSocietyInfo(null);
        return;
      }
      const { data, error } = await supabase
        .from('societies')
        .select('name, address')
        .eq('id', societyId)
        .single();
      if (!error && data) {
        setSocietyInfo({ name: data.name || '', address: data.address || '' });
      } else {
        setSocietyInfo(null);
      }
    };
    fetchSocietyInfo();
  }, [societyId]);
  
  const handleEdit = (expense: ExpenseRecord) => {
    setEditExpense(expense);
    setEditFields({
      description: expense.description,
      category: expense.category,
      amount: expense.credit > 0 ? expense.credit : expense.debit,
    });
    setEditModalOpen(true);
  };

  const handleEditFieldChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditFields((prev) => ({
      ...prev,
      [name]: name === 'amount' ? Number(value) : value,
    }));
  };

  const handleEditSave = async () => {
    if (!editExpense) return;
    setEditLoading(true);
    try {
      const { error } = await supabase
        .from('finance_in_out')
        .update({
          description: editFields.description,
          category: editFields.category,
          amount: editFields.amount,
        })
        .eq('id', Number(editExpense.transaction_id));
      if (error) throw error;
      setEditModalOpen(false);
      setEditExpense(null);
      setRefreshExpenses((prev) => prev + 1); // Trigger refetch to refresh balances
    } catch (error) {
      alert('Failed to update transaction.');
      console.error(error);
    } finally {
      setEditLoading(false);
    }
  };

  const handleEditCancel = () => {
    setEditModalOpen(false);
    setEditExpense(null);
  };

  const handleDelete = async (expense?: ExpenseRecord) => {
    const exp = expense || editExpense;
    if (!exp) return;
    const confirmed = window.confirm('Are you sure you want to delete this transaction?');
    if (!confirmed) return;
    try {
      const { error } = await supabase
        .from('finance_in_out')
        .delete()
        .eq('id', Number(exp.transaction_id));
      if (error) throw error;
      setExpenses((prev) => prev.filter(e => e.transaction_id !== exp.transaction_id));
      setEditModalOpen(false);
      setEditExpense(null);
    } catch (error) {
      alert('Failed to delete transaction.');
      console.error(error);
    }
  };

  // Prepare data for CSV export with custom header
    const prepareExportData = () => {
      // Header rows
      const rows: any[] = [];
      // Title row (A1)
      rows.push([
        'Society Expense Report', '', '', '', '', '', '', '', ''
      ]);
      // Society name (A2)
      rows.push([
        societyInfo?.name || '', '', '', '', 'Month:', getMonthName(startDate), ''
      ]);
      // Address (A3)
      rows.push([
        societyInfo?.address || '', '', '', '', 'Exported Date:', formatDate(new Date().toLocaleDateString()) , ''
      ]);
    rows.push([]); // Empty row
    rows.push(['Date', 'Description', 'Category', 'Credit', 'Debit', 'Current Balance']);
    // Data rows
    expenses.forEach(exp => {
      rows.push([
        exp.date,
        exp.description,
        exp.category,
        exp.credit.toString(),
        exp.debit.toString(),
        exp.balance.toString()
      ]);
    });
    return rows;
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
          // Pass this prop to indicate data is already formatted as rows
        />
      </div>
      
      {editModalOpen && editExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md relative">
            <h2 className="text-lg font-semibold mb-4 flex items-center justify-between">
              Edit Transaction
              <button
                className="ml-2 text-red-600 hover:text-red-800"
                onClick={() => handleDelete()}
                title="Delete Transaction"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </h2>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Description</label>
              <input
                type="text"
                name="description"
                value={editFields.description}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Category</label>
              <input
                type="text"
                name="category"
                value={editFields.category}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Amount</label>
              <input
                type="number"
                name="amount"
                value={editFields.amount}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
                min={0}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                className="px-4 py-1 rounded bg-gray-200 hover:bg-gray-300"
                onClick={handleEditCancel}
                disabled={editLoading}
              >
                Cancel
              </button>
              <button
                className="px-4 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                onClick={handleEditSave}
                disabled={editLoading}
              >
                {editLoading ? 'Saving...' : 'Save'}
              </button>
            </div>
            <button
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
              onClick={handleEditCancel}
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>
      )}
      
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
                <TableHead className="text-center">Action</TableHead>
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
                  <TableCell className="text-center">
                    <button
                      className="inline-flex items-center justify-center p-2 rounded hover:bg-blue-100 mr-2"
                      onClick={() => handleEdit(expense)}
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4 text-blue-600" />
                    </button>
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

function getMonthName(startDate: string): string {
  try {
    const date = new Date(startDate);
    return date.toLocaleString('default', { month: 'long' });
  } catch {
    return 'Invalid Date';
  }
}

export default SocietyExpenseReport;

