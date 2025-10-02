import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Search, Download } from 'lucide-react';
import { format, differenceInMonths } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { Card } from '@/components/ui/card';

interface BankBookReportProps {
  societyId: string;
  societyName?: string;
}

interface BankTransaction {
  id: number;
  date: string;
  category: string;
  description: string;
  reference_number: string | null;
  amount: number;
  payment_method: string | null;
  status: string | null;
}

interface BankAccount {
  id: string;
  bank_name: string;
  account_number: string;
}

const BankBookReport = ({ societyId, societyName }: BankBookReportProps) => {
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<BankTransaction[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [selectedBankAccount, setSelectedBankAccount] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState('10');
  const [basedOn, setBasedOn] = useState('transaction_date');
  const [dateRange, setDateRange] = useState({
    start: format(new Date(new Date().setMonth(new Date().getMonth() - 3)), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd'),
  });

  useEffect(() => {
    fetchBankAccounts();
  }, [societyId]);

  useEffect(() => {
    if (selectedBankAccount) {
      fetchBankTransactions();
    }
  }, [societyId, selectedBankAccount, dateRange]);

  useEffect(() => {
    filterTransactions();
  }, [transactions, searchTerm]);

  const fetchBankAccounts = async () => {
    try {
      const { data, error } = await supabase
        .from('society_bank_accounts')
        .select('id, bank_name, account_number')
        .eq('society_id', societyId);

      if (error) throw error;
      setBankAccounts(data || []);
      if (data && data.length > 0) {
        setSelectedBankAccount(data[0].id);
      }
    } catch (error: any) {
      console.error('Error fetching bank accounts:', error);
      toast({ variant: "destructive", title: "Failed to fetch bank accounts" });
    }
  };

  const fetchBankTransactions = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('finance_in_out')
        .select('*')
        .eq('society_id', societyId)
        .in('payment_method', ['Bank Transfer', 'Cheque', 'UPI'])
        .gte('date', dateRange.start)
        .lte('date', dateRange.end)
        .order('date', { ascending: true });

      if (error) throw error;
      setTransactions(data || []);
    } catch (error: any) {
      console.error('Error fetching bank transactions:', error);
      toast({ variant: "destructive", title: "Failed to fetch bank transactions" });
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
      const isIncome = ['Sales', 'Services', 'Rent Income', 'Interest', 'Commission', 'Investments', 'Misc. Income'].includes(transaction.category);
      balance += isIncome ? transaction.amount : -transaction.amount;
    }
    return balance;
  };

  const handleDownload = () => {
    toast({ title: "Download feature coming soon!" });
  };

  const validateDateRange = () => {
    const monthsDiff = differenceInMonths(new Date(dateRange.end), new Date(dateRange.start));
    if (monthsDiff > 3) {
      toast({ 
        variant: "destructive", 
        title: "Invalid date range", 
        description: "Maximum selectable range is 3 months" 
      });
      return false;
    }
    return true;
  };

  const handleSearch = () => {
    if (validateDateRange()) {
      fetchBankTransactions();
    }
  };

  const selectedBank = bankAccounts.find(b => b.id === selectedBankAccount);
  const displayedTransactions = filteredTransactions.slice(0, parseInt(recordsPerPage));

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex justify-between items-start mb-6">
          <h2 className="text-2xl font-bold">Bank Book</h2>
          <Button onClick={handleDownload} className="bg-teal-600 hover:bg-teal-700">
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
        </div>

        {/* Header Information */}
        <div className="grid grid-cols-2 gap-8 mb-6 pb-4 border-b">
          <div className="space-y-2">
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Society:</span>
              <span>{societyName || 'N/A'}</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Ledger Name:</span>
              <span>{selectedBank?.bank_name || 'N/A'}</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Period:</span>
              <span>({format(new Date(dateRange.start), 'dd-MMM-yyyy')} - {format(new Date(dateRange.end), 'dd-MMM-yyyy')})</span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Group Name:</span>
              <span>Bank Accounts</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Ledger No:</span>
              <span>2110001</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-32">Bank Account No:</span>
              <span>{selectedBank?.account_number || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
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
            <p className="text-xs text-muted-foreground mt-1">Max. selectable range is 3 months</p>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Bank Name</label>
            <Select value={selectedBankAccount} onValueChange={setSelectedBankAccount}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {bankAccounts.map(account => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.bank_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Based On</label>
            <RadioGroup value={basedOn} onValueChange={setBasedOn}>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="transaction_date" id="transaction_date" />
                  <Label htmlFor="transaction_date" className="cursor-pointer">Transaction Date</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="clearance_date" id="clearance_date" />
                  <Label htmlFor="clearance_date" className="cursor-pointer">Clearance Date</Label>
                </div>
              </div>
            </RadioGroup>
          </div>
          <div className="flex items-end">
            <Button onClick={handleSearch} className="w-full bg-teal-600 hover:bg-teal-700">
              <Search className="h-4 w-4 mr-2" />
              Search
            </Button>
          </div>
        </div>

        {/* Table Controls */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm">Show</span>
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
            <span className="text-sm">Entries</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm">Search:</span>
            <Input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64"
              placeholder="Ref.No/SettlementId/Voucher No."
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
            No bank transactions found for the selected period.
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>All Voucher Types</TableHead>
                  <TableHead>Flat No</TableHead>
                  <TableHead>Particulars</TableHead>
                  <TableHead>Reference No</TableHead>
                  <TableHead>Voucher No</TableHead>
                  <TableHead>Settlement ID</TableHead>
                  <TableHead>Sett. ID (Last 8 Chars)</TableHead>
                  <TableHead className="text-right">Debit</TableHead>
                  <TableHead className="text-right">Credit</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedTransactions.map((transaction, index) => {
                  const isIncome = ['Sales', 'Services', 'Rent Income', 'Interest', 'Commission', 'Investments', 'Misc. Income'].includes(transaction.category);
                  const balance = calculateBalance(index);
                  const settlementId = transaction.reference_number || '';
                  const last8Chars = settlementId.slice(-8);
                  
                  return (
                    <TableRow key={transaction.id}>
                      <TableCell>{format(new Date(transaction.date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>{transaction.category}</TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>{transaction.description}</TableCell>
                      <TableCell>{transaction.reference_number || '-'}</TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>{settlementId || '-'}</TableCell>
                      <TableCell>{last8Chars || '-'}</TableCell>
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

export default BankBookReport;
