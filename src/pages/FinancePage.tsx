import { useState, useEffect } from 'react';
import { BriefcaseBusiness, Plus, IndianRupee, Filter } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { Transaction } from '@/lib/database.types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ReportsSection from '@/components/finance/ReportsSection';

// Transaction form schema
const transactionSchema = z.object({
  amount: z.coerce.number().positive('Amount must be positive'),
  type: z.enum(['income', 'expense']),
  description: z.string().min(3, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
  transaction_date: z.string(),
  reference_number: z.string().optional(),
  payment_method: z.string().optional()
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

const FinancePage = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [selectedSociety, setSelectedSociety] = useState<string | null>(null);
  const [societies, setSocieties] = useState<{ id: string, name: string }[]>([]);
  const [openTransactionDialog, setOpenTransactionDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'transactions' | 'reports'>('transactions');

  // Summary calculations
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, transaction) => sum + transaction.amount, 0);
    
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, transaction) => sum + transaction.amount, 0);
    
  const balance = totalIncome - totalExpenses;

  // Create transaction form
  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      amount: 0,
      type: 'income',
      description: '',
      category: '',
      transaction_date: format(new Date(), 'yyyy-MM-dd'),
      reference_number: '',
      payment_method: ''
    }
  });

  // Fetch societies that the user has access to
  useEffect(() => {
    if (!user) return;
    
    const fetchSocieties = async () => {
      try {
        let query = supabase.from('societies').select('id, name');
        
        // Filter based on user role
        if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
          query = query.eq('branch_id', user.branchId);
        } else if ([UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER].includes(user.role) && user.societyId) {
          query = query.eq('id', user.societyId);
        } else if (user.role === UserRole.SUPER_ADMIN && user.branchId) {
          query = query.eq('branch_id', user.branchId);
        }
        
        const { data, error } = await query;
        
        if (error) {
          console.error('Error fetching societies:', error);
          return;
        }
        
        setSocieties(data || []);
        
        // Default to user's society if they have one, or the first society in the list
        if (user.societyId) {
          setSelectedSociety(user.societyId);
        } else if (data && data.length > 0) {
          setSelectedSociety(data[0].id);
        }
      } catch (error) {
        console.error('Error fetching societies:', error);
      }
    };
    
    fetchSocieties();
  }, [user]);

  // Fetch transactions when society changes
  useEffect(() => {
    if (!selectedSociety) return;
    
    const fetchTransactions = async () => {
      setIsLoading(true);
      try {
        let query = supabase
          .from('transactions')
          .select('*')
          .eq('society_id', selectedSociety)
          .order('transaction_date', { ascending: false });
          
        if (filter !== 'all') {
          query = query.eq('type', filter);
        }
        
        const { data, error } = await query;
        
        if (error) {
          console.error('Error fetching transactions:', error);
          return;
        }
        
        setTransactions(data as Transaction[] || []);
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchTransactions();
  }, [selectedSociety, filter]);

  // Handle form submission
  const onSubmit = async (values: TransactionFormValues) => {
    if (!selectedSociety || !user) {
      toast.error('You must select a society first');
      return;
    }
    
    try {
      const newTransaction = {
        society_id: selectedSociety,
        amount: values.amount,
        type: values.type,
        description: values.description,
        category: values.category,
        transaction_date: values.transaction_date,
        reference_number: values.reference_number || null,
        payment_method: values.payment_method || null,
        created_by: user.id
      };
      
      const { error } = await supabase
        .from('transactions')
        .insert(newTransaction);
        
      if (error) {
        console.error('Error adding transaction:', error);
        toast.error('Failed to add transaction');
        return;
      }
      
      toast.success('Transaction added successfully');
      form.reset();
      setOpenTransactionDialog(false);
      
      // Refresh transactions
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('society_id', selectedSociety)
        .order('transaction_date', { ascending: false });
        
      setTransactions(data as Transaction[] || []);
    } catch (error) {
      console.error('Error adding transaction:', error);
      toast.error('Failed to add transaction');
    }
  };

  // Check if user has permission to add transactions
  const canAddTransactions = user && [
    UserRole.SUPER_ADMIN, 
    UserRole.ADMIN, 
    UserRole.MANAGER, 
    UserRole.SCT
  ].includes(user.role);

  return (
    <PageLayout title="Finance" icon={<BriefcaseBusiness className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <p className="text-muted-foreground">
              Manage financial records, transactions, and reports.
            </p>
            <div className="mt-2">
              <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'transactions' | 'reports')}>
                <TabsList>
                  <TabsTrigger value="transactions">Transactions</TabsTrigger>
                  <TabsTrigger value="reports">Reports</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
          
          {/* Society selector and Add Transaction button moved here to always be visible */}
          {societies.length > 0 && activeTab === 'transactions' && (
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <Select
                value={selectedSociety || ''}
                onValueChange={setSelectedSociety}
              >
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="Select Society" />
                </SelectTrigger>
                <SelectContent>
                  {societies.map((society) => (
                    <SelectItem key={society.id} value={society.id}>
                      {society.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {canAddTransactions && (
                <Dialog open={openTransactionDialog} onOpenChange={setOpenTransactionDialog}>
                  <DialogTrigger asChild>
                    <Button><Plus className="h-4 w-4 mr-2" /> Add Transaction</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                      <DialogTitle>Add Transaction</DialogTitle>
                    </DialogHeader>
                    
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="type"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Transaction Type</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select transaction type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="income">Income</SelectItem>
                                  <SelectItem value="expense">Expense</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="amount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Amount (₹)</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" min="0" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="category"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Category</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description</FormLabel>
                              <FormControl>
                                <Textarea {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="transaction_date"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Date</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="payment_method"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Payment Method</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="reference_number"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Reference Number</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <Button type="submit" className="w-full">Add Transaction</Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          )}
        </div>
        
        <TabsContent value="transactions" className={activeTab === 'transactions' ? 'block' : 'hidden'}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-2">Total Income</h3>
              <div className="text-3xl font-bold text-green-500 flex items-center">
                <IndianRupee className="h-6 w-6 mr-1" />
                {isLoading ? (
                  <div className="h-8 w-8 rounded-full border-2 border-green-500 border-t-transparent animate-spin" />
                ) : (
                  totalIncome.toFixed(2)
                )}
              </div>
            </div>
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-2">Total Expenses</h3>
              <div className="text-3xl font-bold text-destructive flex items-center">
                <IndianRupee className="h-6 w-6 mr-1" />
                {isLoading ? (
                  <div className="h-8 w-8 rounded-full border-2 border-destructive border-t-transparent animate-spin" />
                ) : (
                  totalExpenses.toFixed(2)
                )}
              </div>
            </div>
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-2">Balance</h3>
              <div className={`text-3xl font-bold flex items-center ${balance >= 0 ? 'text-green-500' : 'text-destructive'}`}>
                <IndianRupee className="h-6 w-6 mr-1" />
                {isLoading ? (
                  <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                ) : (
                  balance.toFixed(2)
                )}
              </div>
            </div>
          </div>
          
          <div className="bg-card rounded-lg border p-6 mt-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
              <h3 className="font-medium">Recent Transactions</h3>
              
              <div className="flex items-center mt-2 sm:mt-0">
                <Filter className="h-4 w-4 mr-2" />
                <Tabs value={filter} onValueChange={(value) => setFilter(value as 'all' | 'income' | 'expense')}>
                  <TabsList>
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="income">Income</TabsTrigger>
                    <TabsTrigger value="expense">Expense</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>
            
            {isLoading ? (
              <div className="flex justify-center items-center h-40">
                <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center p-8 text-muted-foreground">
                No transactions found. Add a transaction to get started.
              </div>
            ) : (
              <div className="space-y-4 mt-4">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="border rounded-md p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-medium">{transaction.description}</h4>
                        <p className="text-sm text-muted-foreground">{transaction.category}</p>
                      </div>
                      <div className={`font-semibold flex items-center ${transaction.type === 'income' ? 'text-green-500' : 'text-destructive'}`}>
                        <IndianRupee className="h-4 w-4 mr-1" />
                        {transaction.amount.toFixed(2)}
                      </div>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between text-sm">
                      <div className="text-muted-foreground">
                        {transaction.payment_method && `${transaction.payment_method}${transaction.reference_number ? ` • ${transaction.reference_number}` : ''}`}
                      </div>
                      <div className="text-muted-foreground">
                        {new Date(transaction.transaction_date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
        
        <TabsContent value="reports" className={activeTab === 'reports' ? 'block' : 'hidden'}>
          <ReportsSection 
            societies={societies} 
            selectedSociety={selectedSociety} 
            onSocietyChange={setSelectedSociety}
          />
        </TabsContent>
      </div>
    </PageLayout>
  );
};

export default FinancePage;
