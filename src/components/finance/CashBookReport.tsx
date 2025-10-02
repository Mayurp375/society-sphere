import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { Card } from '@/components/ui/card';

interface CashBookReportProps {
  societyId: string;
  societyName?: string;
}

interface CashTransaction {
  id: number;
  date: string;
  category: string;
  description: string;
  reference_number: string | null;
  amount: number;
  payment_method: string | null;
  status: string | null;
}

const CashBookReport = ({ societyId, societyName }: CashBookReportProps) => {
  const [transactions, setTransactions] = useState<CashTransaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<CashTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState('10');
  const [dateRange, setDateRange] = useState({
    start: format(new Date(new Date().getFullYear(), 3, 1), 'yyyy-MM-dd'), // Apr 1
    end: format(new Date(new Date().getFullYear() + 1, 2, 31), 'yyyy-MM-dd'), // Mar 31 next year
  });
  const [cashHead, setCashHead] = useState('Cash');

  useEffect(() => {
    fetchCashTransactions();
  }, [societyId, dateRange]);

  useEffect(() => {
    filterTransactions();
  }, [transactions, searchTerm]);

  const fetchCashTransactions = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('finance_in_out')
        .select('*')
        .eq('society_id', societyId)
        .eq('payment_method', 'Cash')
        .gte('date', dateRange.start)
        .lte('date', dateRange.end)
        .order('date', { ascending: true });

      if (error) throw error;
      setTransactions(data || []);
    } catch (error: any) {
      console.error('Error fetching cash transactions:', error);
      toast({ variant: "destructive", title: "Failed to fetch cash transactions" });
    } finally {
      setIsLoading(false);
    }
  };

  const filterTransactions = () => {
    if (!searchTerm) {
      setFilteredTransactions(transactions);
      return;
    }

    const filtered = transactions.filter(t =>
      t.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.reference_number?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredTransactions(filtered);
  };

  const calculateBalance = (index: number) => {
    let balance = 0;
    for (let i = 0; i <= index; i++) {
      const transaction = filteredTransactions[i];
      // Income categories add to balance, expense categories subtract
      const isIncome = ['Sales', 'Services', 'Rent Income', 'Interest', 'Commission', 'Investments', 'Misc. Income'].includes(transaction.category);
      balance += isIncome ? transaction.amount : -transaction.amount;
    }
    return balance;
  };

  const displayedTransactions = filteredTransactions.slice(0, parseInt(recordsPerPage));

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="text-2xl font-bold text-center mb-6">Cash Book</h2>

        {/* Header Information */}
        <div className="grid grid-cols-2 gap-8 mb-6 pb-4 border-b">
          <div className="space-y-2">
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Society:</span>
              <span>{societyName || 'N/A'}</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Ledger Name:</span>
              <span>Cash</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Period:</span>
              <span>({format(new Date(dateRange.start), 'dd-MMM-yyyy')} - {format(new Date(dateRange.end), 'dd-MMM-yyyy')})</span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Group Name:</span>
              <span>Cash-in-hand</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Ledger No:</span>
              <span>2010001</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="text-sm font-medium mb-2 block">Date Range</label>
            <div className="flex gap-2">
              <Input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              />
              <Input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Cash Head</label>
            <Select value={cashHead} onValueChange={setCashHead}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cash">Cash</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={fetchCashTransactions} className="w-full bg-teal-600 hover:bg-teal-700">
              <Search className="h-4 w-4 mr-2" />
              Search
            </Button>
          </div>
        </div>

        {/* Table Controls */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm">Display</span>
            <Select value={recordsPerPage} onValueChange={setRecordsPerPage}>
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-sm">records</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm">Search:</span>
            <Input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64"
              placeholder="Search transactions..."
            />
          </div>
        </div>

        {/* Transactions Table */}
        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          </div>
        ) : displayedTransactions.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">
            No cash transactions found for the selected period.
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Flat No</TableHead>
                  <TableHead>Particulars</TableHead>
                  <TableHead>Reference No</TableHead>
                  <TableHead>Voucher No</TableHead>
                  <TableHead className="text-right">Debit</TableHead>
                  <TableHead className="text-right">Credit</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedTransactions.map((transaction, index) => {
                  const isIncome = ['Sales', 'Services', 'Rent Income', 'Interest', 'Commission', 'Investments', 'Misc. Income'].includes(transaction.category);
                  const balance = calculateBalance(index);
                  return (
                    <TableRow key={transaction.id}>
                      <TableCell>{format(new Date(transaction.date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>{transaction.category}</TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>{transaction.description}</TableCell>
                      <TableCell>{transaction.reference_number || '-'}</TableCell>
                      <TableCell>-</TableCell>
                      <TableCell className="text-right text-destructive">
                        {!isIncome ? transaction.amount.toFixed(2) : '-'}
                      </TableCell>
                      <TableCell className="text-right text-green-600">
                        {isIncome ? transaction.amount.toFixed(2) : '-'}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {balance.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default CashBookReport;
