import { useState, useEffect } from 'react';
import { Plus, CreditCard, Edit, Calendar, Search, Download } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

import PageLayout from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/components/ui/tabs';

type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';

interface Payment {
  id: string;
  branch_id: number | null;
  amount: number;
  payment_date: string;
  valid_until: string;
  payment_status: PaymentStatus;
  payment_method: string | null;
  transaction_id: string | null;
  notes: string | null;
}

interface Branch {
  id: number;
  name: string;
}

const paymentSchema = z.object({
  branch_id: z.number({required_error: "Branch is required"}),
  amount: z.number().min(0.01, {message: "Amount must be greater than 0"}),
  payment_date: z.string().min(1, {message: "Payment date is required"}),
  valid_until: z.string().min(1, {message: "Expiry date is required"}),
  payment_status: z.enum(['pending', 'completed', 'failed', 'refunded']),
  payment_method: z.string().optional(),
  transaction_id: z.string().optional(),
  notes: z.string().optional(),
});

const mapToPaymentStatus = (status: string): PaymentStatus => {
  if (status === 'pending' || status === 'completed' || status === 'failed' || status === 'refunded') {
    return status as PaymentStatus;
  }
  return 'pending'; // Default fallback
};

const PaymentsPage = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const form = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      branch_id: undefined,
      amount: undefined,
      payment_date: new Date().toISOString().split('T')[0],
      valid_until: new Date(new Date().setMonth(new Date().getMonth() + 6)).toISOString().split('T')[0],
      payment_status: 'completed',
      payment_method: '',
      transaction_id: '',
      notes: ''
    }
  });

  // Helper to fetch payments
  const fetchPayments = async () => {
    setIsLoading(true);
    try {
      const { data: paymentsData, error: paymentsError } = await supabase
        .from('subscription_payments')
        .select('id, branch_id, amount, payment_date, valid_until, payment_status, payment_method, transaction_id, notes')
        .order('payment_date', { ascending: false });
      if (paymentsError) throw paymentsError;
      const typedPayments: Payment[] = (paymentsData || []).map(payment => ({
        ...payment,
        payment_status: mapToPaymentStatus(payment.payment_status)
      }));
      setPayments(typedPayments);
    } catch (error) {
      console.error('Error fetching payments:', error);
      toast.error('Failed to load payments');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        await fetchPayments();
        const { data: branchesData, error: branchesError } = await supabase
          .from('branches')
          .select('id, name')
          .order('name', { ascending: true });
        if (branchesData) setBranches(branchesData);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const getBranchName = (branchId: number | null) => {
    if (!branchId) return 'N/A';
    const branch = branches.find(b => b.id === branchId);
    return branch ? branch.name : 'Unknown';
  };

  const handleAddPayment = async (data: z.infer<typeof paymentSchema>) => {
    try {
      const { error } = await supabase
        .from('subscription_payments')
        .insert({
          branch_id: data.branch_id,
          amount: data.amount,
          payment_date: data.payment_date,
          valid_until: data.valid_until,
          payment_status: data.payment_status,
          payment_method: data.payment_method || null,
          transaction_id: data.transaction_id || null,
          notes: data.notes || null
        });
      if (error) throw error;
      await fetchPayments();
      setIsAddDialogOpen(false);
      form.reset();
      toast.success('Payment record added successfully');
    } catch (error: any) {
      console.error('Error adding payment:', error);
      toast.error(error.message || 'Failed to add payment record');
    }
  };

  const filteredPayments = payments.filter(payment => {
    const query = searchQuery.toLowerCase();
    const branchName = getBranchName(payment.branch_id).toLowerCase();
    
    const matchesSearch = 
      branchName.includes(query) ||
      payment.payment_status.includes(query) ||
      (payment.payment_method && payment.payment_method.toLowerCase().includes(query)) ||
      (payment.transaction_id && payment.transaction_id.toLowerCase().includes(query));
    
    if (activeTab === 'all') return matchesSearch;
    return matchesSearch && payment.payment_status === activeTab;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'refunded':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <PageLayout title="Subscription Payments" icon={<CreditCard className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search payments..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => {
              const headers = ['Branch', 'Amount', 'Payment Date', 'Valid Until', 'Status', 'Method', 'Transaction ID', 'Notes'];
              const rows = filteredPayments.map(p => [
                getBranchName(p.branch_id),
                p.amount.toString(),
                formatDate(p.payment_date),
                formatDate(p.valid_until),
                p.payment_status,
                p.payment_method || '',
                p.transaction_id || '',
                p.notes || ''
              ]);
              
              const csvContent = [
                headers.join(','),
                ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
              ].join('\n');
              
              const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.setAttribute('href', url);
              link.setAttribute('download', `payments_${new Date().toISOString().split('T')[0]}.csv`);
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            
            <Button onClick={() => {
              form.reset({
                branch_id: undefined,
                amount: undefined,
                payment_date: new Date().toISOString().split('T')[0],
                valid_until: new Date(new Date().setMonth(new Date().getMonth() + 6)).toISOString().split('T')[0],
                payment_status: 'completed',
                payment_method: '',
                transaction_id: '',
                notes: ''
              });
              setIsAddDialogOpen(true);
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Payment
            </Button>
          </div>
        </div>
        
        <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="failed">Failed</TabsTrigger>
            <TabsTrigger value="refunded">Refunded</TabsTrigger>
          </TabsList>
          
          <TabsContent value={activeTab} className="mt-4">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
              </div>
            ) : (
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Branch</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Payment Date</TableHead>
                      <TableHead>Valid Until</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Payment Method</TableHead>
                      <TableHead>Transaction ID</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPayments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                          No payments found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPayments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell className="font-medium">{getBranchName(payment.branch_id)}</TableCell>
                          <TableCell>{formatAmount(payment.amount)}</TableCell>
                          <TableCell>{formatDate(payment.payment_date)}</TableCell>
                          <TableCell>{formatDate(payment.valid_until)}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusClass(payment.payment_status)}`}>
                              {payment.payment_status}
                            </span>
                          </TableCell>
                          <TableCell>{payment.payment_method || '-'}</TableCell>
                          <TableCell>{payment.transaction_id || '-'}</TableCell>
                          <TableCell>{payment.notes || '-'}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Payment Record</DialogTitle>
            <DialogDescription>
              Record a new subscription payment for a branch.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAddPayment)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="branch_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Branch</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(parseInt(value))} 
                      defaultValue={field.value?.toString()}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a branch" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {branches
                          .filter((branch) => branch.id && branch.id.toString().trim() !== '')
                          .map((branch) => (
                            <SelectItem key={branch.id} value={branch.id.toString()}>
                              {branch.name}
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
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01" 
                        min="0"
                        placeholder="0.00"
                        {...field}
                        onChange={e => field.onChange(parseFloat(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="payment_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="valid_until"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valid Until</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="payment_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                        <SelectItem value="refunded">Refunded</SelectItem>
                      </SelectContent>
                    </Select>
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
                      <Input {...field} placeholder="Credit Card, Bank Transfer, etc." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="transaction_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Transaction ID</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Transaction reference number" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Additional information" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Payment</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default PaymentsPage;

