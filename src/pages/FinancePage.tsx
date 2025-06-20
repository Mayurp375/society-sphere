import { useState, useEffect } from 'react';
import { BriefcaseBusiness, Plus, IndianRupee, Filter } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { Transaction as BaseTransaction } from '@/lib/database.types';

// Extend Transaction type to include optional status
type Transaction = BaseTransaction & {
  status?: string | null;
};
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
import { useQuery } from '@tanstack/react-query';

const transactionSchema = z.object({
  amount: z.coerce.number().positive('Amount must be positive'),
  type: z.enum(['income', 'expense']),
  description: z.string().min(3, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
  transaction_date: z.string(),
  reference_number: z.string().optional(),
  payment_method: z.string().optional(),
  member_id: z.string().optional(),
  status: z.string().optional(), // <-- Add status field
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

// Define a type for the finance_in_out table data structure
type FinanceInOut = {
  id: number;
  amount: number | null;
  category: string | null;
  created_at: string;
  date: string | null;
  description: string | null;
  payment_method: string | null;
  reference_number: string | null;
  society_id: string;
  status?: string | null; // <-- Add status
};

// Define a type for society member data
type SocietyMember = {
  id: string;
  flat_number: string;
  wing_building_no?: string;
  flat_owner_name?: string;
  tenant_name?: string;
};

const FinancePage = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [selectedSociety, setSelectedSociety] = useState<string | null>(null);
  const [societies, setSocieties] = useState<{ id: string, name: string }[]>([]);
  const [openTransactionDialog, setOpenTransactionDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'transactions' | 'reports'>('transactions');
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [maintenanceOutstanding, setMaintenanceOutstanding] = useState(0);

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const balance = totalIncome - totalExpenses;

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      amount: 0,
      type: 'income',
      description: '',
      category: '',
      transaction_date: format(new Date(), 'yyyy-MM-dd'),
      reference_number: '',
      payment_method: '',
      member_id: '',
      status: 'Paid', // Default to Paid
    }
  });

  const incomeCategories = [
    'Sales',
    'Services',
    'Rent Income',
    'Interest',
    'Commission',
    'Investments',
    'Misc. Income',
  ];

  const expenseCategories = [
    'Salaries',
    'Maintenance',
    'Repairs',
    'Utilities',
    'Raw Material',
    'Rent',
    'Transport',
    'Marketing',
    'Office Supplies',
    'Misc. Expenses',
  ];

  const paymentMethodOptions = [
    'Cheque',
    'UPI',
    'Cash',
    'Bank Transfer',
    'Credit Card',
  ];

  // Fetch societies using React Query
  const { data: societiesData, isLoading: societiesLoading } = useQuery({
    queryKey: ['societies', user],
    queryFn: async () => {
      try {
        let query = supabase.from('societies').select('*');

        if (user) {
          if (
            user.role === UserRole.MEMBER ||
            user.role === UserRole.COMMITTEE ||
            user.role === UserRole.SCT ||
            user.role === UserRole.TENANT
          ) {
            if (user.societyId) {
              query = query.eq('id', user.societyId);
            } else {
              console.warn('User has member-type role but no societyId');
              setSocieties([]);
              return [];
            }
          } else if (user.role === UserRole.MANAGER) {
            query = query.eq('manager_id', user.id);
          } else if (user.role === UserRole.ADMIN && user.branchId) {
            query = query.eq('branch_id', user.branchId);
          }
        }

        query = query.eq('status', 'active');

        const { data, error } = await query.order('name');

        if (error) {
          console.error('Error fetching societies:', error);
          toast({ variant: "destructive", title: "Failed to fetch societies" });
          return [];
        }

        console.log('Fetched societies:', data);
        return data || [];
      } catch (error: any) {
        console.error('Unexpected error fetching societies:', error);
        toast({ variant: "destructive", title: "An unexpected error occurred while fetching societies" });
        return [];
      }
    },
    enabled: !!user,
  });

  // Set societies when data loads
  useEffect(() => {
    if (societiesData) {
      setSocieties(societiesData);
      
      // Automatically select the first society if available
      if (societiesData.length > 0 && !selectedSociety) {
        setSelectedSociety(societiesData[0].id);
      }
    }
  }, [societiesData, selectedSociety]);

  // Fetch society members when society is selected
  const { data: membersData } = useQuery({
    queryKey: ['members', selectedSociety],
    queryFn: async () => {
      if (!selectedSociety) return [];
      
      const { data, error } = await supabase
        .from('society_members')
        .select('id, flat_number, wing_building_no, flat_owner_name, tenant_name')
        .eq('society_id', selectedSociety)
        .order('flat_number');
        
      if (error) {
        console.error('Error fetching members:', error);
        toast({ variant: "destructive", title: "Failed to fetch members" });
        return [];
      }
      
      return data || [];
    },
    enabled: !!selectedSociety,
  });

  useEffect(() => {
    if (membersData) {
      setMembers(membersData);
    }
  }, [membersData]);

  // Fetch maintenance outstanding amount
  const { data: maintenanceOutstandingData } = useQuery({
    queryKey: ['maintenance-outstanding', selectedSociety],
    queryFn: async () => {
      if (!selectedSociety) return 0;
      
      const { data, error } = await supabase
        .from('maintenance_bills')
        .select('amount')
        .eq('society_id', selectedSociety)
        .lt('due_date', new Date().toISOString().split('T')[0])
        .or('status.is.null,status.neq.paid');
        
      if (error) {
        console.error('Error fetching maintenance outstanding:', error);
        return 0;
      }
      
      return (data || []).reduce((sum, bill) => sum + (bill.amount || 0), 0);
    },
    enabled: !!selectedSociety,
  });

  useEffect(() => {
    if (maintenanceOutstandingData !== undefined) {
      setMaintenanceOutstanding(maintenanceOutstandingData);
    }
  }, [maintenanceOutstandingData]);

  // Fetch transactions using React Query
  const { 
    data: transactionData, 
    isLoading: transactionLoading,
    refetch: refetchTransactions
  } = useQuery({
    queryKey: ['transactions', selectedSociety, filter],
    queryFn: async () => {
      if (!selectedSociety) return [];
      
      try {
        let query = supabase
          .from('finance_in_out') 
          .select('*') 
          .eq('society_id', selectedSociety);

        if (filter === 'income' || filter === 'expense') {
          // Use category field to determine transaction type
          if (filter === 'income') {
            query = query.in('category', incomeCategories);
          } else {
            query = query.in('category', expenseCategories);
          }
        }

        const { data, error } = await query.order('date', { ascending: false });

        if (error) {
          console.error('Error fetching transactions:', error);
          toast({ variant: "destructive", title: "Failed to fetch transactions" });
          return [];
        }

        console.log('Fetched transactions:', data);

        // Map the finance_in_out data to the Transaction type
        const mappedTransactions = (data || []).map((item: FinanceInOut) => {
          // Determine if it's income or expense based on the category
          const transactionType = incomeCategories.includes(item.category || '') ? 'income' as const : 'expense' as const;
          return {
            id: item.id.toString(),
            amount: item.amount || 0,
            type: transactionType,
            description: item.description || '',
            category: item.category || '',
            transaction_date: item.date || '',
            reference_number: item.reference_number || '',
            payment_method: item.payment_method || '',
            society_id: item.society_id,
            created_at: item.created_at,
            created_by: user?.id || '',
            status: item.status || (transactionType === 'expense' ? 'Paid' : undefined), // fallback for old data
          };
        });
        return mappedTransactions;
      } catch (error) {
        console.error('Unexpected error fetching transactions:', error);
        toast({ variant: "destructive", title: "An unexpected error occurred while fetching transactions" });
        return [];
      }
    },
    enabled: !!selectedSociety,
  });

  useEffect(() => {
    if (transactionData) {
      setTransactions(transactionData);
      setIsLoading(false);
    } else {
      setIsLoading(transactionLoading);
    }
  }, [transactionData, transactionLoading]);

  // Outstanding Amount: sum of all unpaid expenses + maintenance outstanding
  const outstandingAmount = transactions
    .filter(t => t.type === 'expense' && t.status === 'Unpaid')
    .reduce((sum, transaction) => sum + transaction.amount, 0) + maintenanceOutstanding;

  const onSubmit = async (values: TransactionFormValues) => {
    if (!selectedSociety || !user) {
      toast({ variant: "destructive", title: "You must select a society first" });
      return;
    }

    try {
      // Determine if it's income or expense based on the form type
      const isIncome = values.type === 'income';
      
      const newTransaction: any = {
        society_id: selectedSociety,
        amount: values.amount,
        description: values.description,
        category: values.category,
        date: values.transaction_date, // Use date field instead of transaction_date
        reference_number: values.reference_number || null,
        payment_method: values.payment_method || null,
      };

      if (!isIncome) {
        newTransaction.status = values.status || 'Paid'; // Only for expense
      }

      console.log('Submitting transaction:', newTransaction);

      const { error } = await supabase
        .from('finance_in_out')
        .insert(newTransaction);

      if (error) {
        console.error('Supabase error:', error);
        toast({ variant: "destructive", title: `Failed to add transaction: ${error.message}` });
        return;
      }

      toast({ title: "Transaction added successfully" });
      form.reset();
      setOpenTransactionDialog(false);

      // Refresh transaction data
      refetchTransactions();
    } catch (error: any) {
      console.error('Unexpected error adding transaction:', error);
      toast({ variant: "destructive", title: "An unexpected error occurred while adding the transaction" });
    }
  };

  const canAddTransactions = user && [
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.MANAGER,
    UserRole.SCT,
    UserRole.TENANT
  ].includes(user.role);

  const renderFormattedDate = (date: string) => {
    try {
      return format(new Date(date), 'dd-MMM-yy');
    } catch {
      return date;
    }
  };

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
                    <Button onClick={() => setOpenTransactionDialog(true)}>
                      <Plus className="h-4 w-4 mr-2" /> Add New Transaction
                    </Button>
                  </DialogTrigger>
                  <DialogContent
                    className="sm:max-w-[500px]"
                    aria-describedby="add-transaction-description"
                  >
                    <DialogHeader>
                      <DialogTitle>Add Transaction</DialogTitle>
                      <p id="add-transaction-description" className="text-sm text-muted-foreground">
                        Fill in the details below to add a new transaction.
                      </p>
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
                                onValueChange={value => {
                                  field.onChange(value);
                                  // Reset status to Paid when switching to income
                                  if (value === 'income') form.setValue('status', undefined);
                                  else form.setValue('status', 'Paid');
                                }}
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
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select category" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {(form.getValues('type') === 'income' ? incomeCategories : expenseCategories).map((category) => (
                                    <SelectItem key={category} value={category}>
                                      {category}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* {form.getValues('type') === 'income' && (
                          <FormField
                            control={form.control}
                            name="member_id"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Member</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select member" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {members.length === 0 ? (
                                      <SelectItem value="no-members" disabled>No members found</SelectItem>
                                    ) : (
                                      members.map((member) => (
                                        <SelectItem key={member.id} value={member.id}>
                                          {(member.flat_owner_name || member.tenant_name || "Unknown")} - {member.wing_building_no ? `${member.wing_building_no}-` : ''}{member.flat_number}
                                        </SelectItem>
                                      ))
                                    }
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        )} */}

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
                                <Input
                                  type="date"
                                  {...field}
                                  max={format(new Date(), 'yyyy-MM-dd')}
                                />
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
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select payment method" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {paymentMethodOptions.map((method) => (
                                    <SelectItem key={method} value={method}>
                                      {method}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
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

                        {/* Show Paid/Unpaid only for expense */}
                        {form.watch('type') === 'expense' && (
                          <FormField
                            control={form.control}
                            name="status"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Status</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select status" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="Paid">Paid</SelectItem>
                                    <SelectItem value="Unpaid">Unpaid</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        )}

                        <Button type="submit" className="w-full">Add Transaction</Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          )}
        </div>

        <Tabs value={activeTab} className="w-full">
          <TabsContent value="transactions">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                <h3 className="font-medium mb-2">Outstanding Amount</h3>
                <div className="text-3xl font-bold text-yellow-600 flex items-center">
                  <IndianRupee className="h-6 w-6 mr-1" />
                  {isLoading ? (
                    <div className="h-8 w-8 rounded-full border-2 border-yellow-600 border-t-transparent animate-spin" />
                  ) : (
                    outstandingAmount.toFixed(2)
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Finance: ₹{(outstandingAmount - maintenanceOutstanding).toFixed(2)} | Maintenance: ₹{maintenanceOutstanding.toFixed(2)}
                </p>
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
                  {transactions.slice(0, 15).map((transaction) => (
                    <div key={transaction.id} className="border rounded-md p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-medium">{transaction.description}</h4>
                          <p className="text-sm text-muted-foreground">{transaction.category}</p>
                          {transaction.type === 'expense' && (
                            <span className={`inline-block text-xs mt-1 px-2 py-0.5 rounded-full ${transaction.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                              {transaction.status || 'Paid'}
                            </span>
                          )}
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
                          {renderFormattedDate(transaction.transaction_date)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="reports">
            <ReportsSection
              societies={societies}
              selectedSociety={selectedSociety}
              onSocietyChange={setSelectedSociety}
            />
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
};

export default FinancePage;
