import { useState, useEffect } from 'react';
import { BriefcaseBusiness, Plus, IndianRupee, Filter } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useSociety } from '@/contexts/SocietyContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { Transaction as BaseTransaction } from '@/lib/database.types';

// Extend Transaction type to include optional status and maintenance_bill_id
type Transaction = BaseTransaction & {
  status?: string | null;
  maintenance_bill_id?: string | null;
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const transactionSchema = z.object({
  amount: z.coerce.number().positive('Amount must be positive'),
  type: z.enum(['income', 'expense']),
  description: z.string().min(3, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
  transaction_date: z.string(),
  reference_number: z.string().optional(),
  payment_method: z.string().optional(),
  member_id: z.string().optional(),
  status: z.string().optional(),
  maintenance_bill_id: z.string().optional(),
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
  status?: string | null;
  maintenance_bill_id?: string | null;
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
  const { selectedSocietyId } = useSociety();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [societies, setSocieties] = useState<{ id: string, name: string }[]>([]);
  const [openTransactionDialog, setOpenTransactionDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'transactions' | 'reports'>('transactions');
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [maintenanceOutstanding, setMaintenanceOutstanding] = useState(0);
  const [maintenanceBills, setMaintenanceBills] = useState<Array<{id: string, bill_number: string, amount: number}>>([]);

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
      status: 'Paid',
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
    }
  }, [societiesData]);

  // Fetch society members when society is selected
  const { data: membersData } = useQuery({
    queryKey: ['members', selectedSocietyId],
    queryFn: async () => {
      if (!selectedSocietyId) return [];
      
      const { data, error } = await supabase
        .from('society_members')
        .select('id, flat_number, wing_building_no, flat_owner_name, tenant_name')
        .eq('society_id', selectedSocietyId)
        .order('flat_number');
        
      if (error) {
        console.error('Error fetching members:', error);
        toast({ variant: "destructive", title: "Failed to fetch members" });
        return [];
      }
      
      return data || [];
    },
    enabled: !!selectedSocietyId,
  });

  useEffect(() => {
    if (membersData) {
      setMembers(membersData);
    }
  }, [membersData]);

  // Fetch maintenance bills for linking
  const { data: maintenanceBillsData } = useQuery({
    queryKey: ['maintenance-bills-for-finance', selectedSocietyId],
    queryFn: async () => {
      if (!selectedSocietyId) return [];
      
      const { data, error } = await supabase
        .from('maintenance_bills')
        .select('id, bill_number, amount, outstanding_amount')
        .eq('society_id', selectedSocietyId)
        .neq('status', 'paid')
        .order('created_at', { ascending: false });
        
      if (error) {
        console.error('Error fetching maintenance bills:', error);
        return [];
      }
      
      return data || [];
    },
    enabled: !!selectedSocietyId,
  });

  useEffect(() => {
    if (maintenanceBillsData) {
      setMaintenanceBills(maintenanceBillsData);
    }
  }, [maintenanceBillsData]);

  // Fetch maintenance outstanding amount - Fixed query without status column
  const { data: maintenanceOutstandingData } = useQuery({
    queryKey: ['maintenance-outstanding', selectedSocietyId],
    queryFn: async () => {
      if (!selectedSocietyId) return 0;
      
      const { data, error } = await supabase
        .from('maintenance_bills')
        .select('amount')
        .eq('society_id', selectedSocietyId)
        .lt('due_date', new Date().toISOString().split('T')[0]);
        
      if (error) {
        console.error('Error fetching maintenance outstanding:', error);
        return 0;
      }
      
      return (data || []).reduce((sum, bill) => sum + (bill.amount || 0), 0);
    },
    enabled: !!selectedSocietyId,
  });

  useEffect(() => {
    if (maintenanceOutstandingData !== undefined) {
      setMaintenanceOutstanding(maintenanceOutstandingData);
    }
  }, [maintenanceOutstandingData]);

  // Fetch maintenance bills outstanding amount
  const { data: maintenanceBillsOutstanding } = useQuery({
    queryKey: ['maintenance-bills-outstanding', selectedSocietyId],
    queryFn: async () => {
      if (!selectedSocietyId) return 0;
      
      const { data, error } = await supabase
        .from('maintenance_bills')
        .select('outstanding_amount')
        .eq('society_id', selectedSocietyId)
        .neq('status', 'paid');
        
      if (error) {
        console.error('Error fetching maintenance bills outstanding:', error);
        return 0;
      }
      
      return (data || []).reduce((sum, bill) => sum + (bill.outstanding_amount || 0), 0);
    },
    enabled: !!selectedSocietyId,
  });

  // Fetch transactions using React Query
  const { 
    data: transactionData, 
    isLoading: transactionLoading,
    refetch: refetchTransactions
  } = useQuery({
    queryKey: ['transactions', selectedSocietyId, filter],
    queryFn: async () => {
      if (!selectedSocietyId) return [];
      
      try {
        let query = supabase
          .from('finance_in_out') 
          .select('*') 
          .eq('society_id', selectedSocietyId);

        if (filter === 'income' || filter === 'expense') {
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
            status: item.status || (transactionType === 'expense' ? 'Paid' : undefined),
            maintenance_bill_id: item.maintenance_bill_id || null,
          };
        });
        return mappedTransactions;
      } catch (error) {
        console.error('Unexpected error fetching transactions:', error);
        toast({ variant: "destructive", title: "An unexpected error occurred while fetching transactions" });
        return [];
      }
    },
    enabled: !!selectedSocietyId,
  });

  useEffect(() => {
    if (transactionData) {
      setTransactions(transactionData);
      setIsLoading(false);
    } else {
      setIsLoading(transactionLoading);
    }
  }, [transactionData, transactionLoading]);

  // Outstanding Amount: sum of all unpaid expenses + maintenance bills outstanding
  const outstandingAmount = transactions
    .filter(t => t.type === 'expense' && t.status === 'Unpaid')
    .reduce((sum, transaction) => sum + transaction.amount, 0) + (maintenanceBillsOutstanding || 0);

  const onSubmit = async (values: TransactionFormValues) => {
    if (!selectedSocietyId || !user) {
      toast({ variant: "destructive", title: "You must select a society first" });
      return;
    }

    try {
      const isIncome = values.type === 'income';
      
      const newTransaction: any = {
        society_id: selectedSocietyId,
        amount: values.amount,
        description: values.description,
        category: values.category,
        date: values.transaction_date,
        reference_number: values.reference_number || null,
        payment_method: values.payment_method || null,
        status: values.status || (isIncome ? 'Received' : 'Paid'),
        maintenance_bill_id: values.maintenance_bill_id || null,
      };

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

  // Show loading or no society selected message
  if (!selectedSocietyId) {
    return (
      <PageLayout title="Finance" icon={<BriefcaseBusiness className="h-6 w-6" />}>
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <BriefcaseBusiness className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground mb-2">No Society Selected</h3>
          <p className="text-sm text-muted-foreground">
            Please select a society from the header to view financial information.
          </p>
        </div>
      </PageLayout>
    );
  }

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

          {activeTab === 'transactions' && canAddTransactions && (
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

                    {form.watch('type') === 'income' && (
                      <FormField
                        control={form.control}
                        name="maintenance_bill_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Link to Maintenance Bill (Optional)</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select maintenance bill" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="">No bill linkage</SelectItem>
                                {maintenanceBills.map((bill) => (
                                  <SelectItem key={bill.id} value={bill.id}>
                                    {bill.bill_number} - ₹{bill.amount}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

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
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Payment Method</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Bill Link</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.slice(0, 15).map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell className="font-medium">
                          {renderFormattedDate(transaction.transaction_date)}
                        </TableCell>
                        <TableCell>{transaction.description}</TableCell>
                        <TableCell>{transaction.category}</TableCell>
                        <TableCell>{transaction.payment_method || '-'}</TableCell>
                        <TableCell>{transaction.reference_number || '-'}</TableCell>
                        <TableCell>
                          {transaction.maintenance_bill_id ? (
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                              Linked to Bill
                            </span>
                          ) : '-'}
                        </TableCell>
                        <TableCell>
                          {transaction.type === 'expense' && (
                            <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${transaction.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                              {transaction.status || 'Paid'}
                            </span>
                          )}
                          {transaction.type === 'income' && (
                            <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                              Received
                            </span>
                          )}
                        </TableCell>
                        <TableCell className={`text-right font-semibold flex items-center justify-end ${transaction.type === 'income' ? 'text-green-500' : 'text-destructive'}`}>
                          <IndianRupee className="h-4 w-4 mr-1" />
                          {transaction.amount.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </TabsContent>

          <TabsContent value="reports">
            <ReportsSection
              societies={societies}
              selectedSociety={selectedSocietyId}
              onSocietyChange={() => {}} // Society selection is handled by the header context
            />
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
};

export default FinancePage;
