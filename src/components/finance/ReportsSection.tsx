import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileChartColumn, FileSpreadsheet, FileChartPie, CalendarRange, CalendarDays, Building, Plus } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import SocietyExpenseReport from './SocietyExpenseReport';
import CollectionReport from './CollectionReport';
import FDDetailsReport from './FDDetailsReport';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { financeService } from '@/services/financeService';
import { supabase } from '@/integrations/supabase/client';

interface ReportsSectionProps {
  societies: { id: string, name: string }[];
  selectedSociety: string | null;
  onSocietyChange: (society: string) => void;
}

// Schema for Collection Report form
const collectionFormSchema = z.object({
  member_id: z.string().min(1, 'Member selection is required'),
  amount: z.coerce.number().positive('Amount must be positive'),
  payment_method: z.string().min(1, 'Payment method is required'),
  reference_number: z.string().optional(),
  transaction_date: z.string(),
  description: z.string().min(3, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
  comment: z.string().optional(), // Added comment field
});

// Schema for FD Details form
const fdFormSchema = z.object({
  bank_name: z.string().min(1, 'Bank name is required'),
  account_number: z.string().min(1, 'Account number is required'),
  amount: z.coerce.number().positive('Amount must be positive'),
  interest_rate: z.coerce.number().min(0, 'Interest rate must be positive or zero'),
  source_of_funds: z.string().min(1, 'Source of funds is required'),
  fd_date: z.string(),
  maturity_date: z.string(),
  reference_number: z.string().optional(),
  comments: z.string().optional(),
});

type CollectionFormValues = z.infer<typeof collectionFormSchema>;
type FDFormValues = z.infer<typeof fdFormSchema>;

interface SocietyMember {
  id: string;
  flat_number: string;
  member_name: string;
  display_name: string;
}

const ReportsSection = ({ societies, selectedSociety, onSocietyChange }: ReportsSectionProps) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('expense');
  const [dateRange, setDateRange] = useState<'custom' | 'monthly'>('monthly');
  const [startDate, setStartDate] = useState(format(new Date(new Date().setDate(1)), 'yyyy-MM-dd')); // First day of current month
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd')); // Today
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [monthOptions, setMonthOptions] = useState<{ value: string, label: string }[]>([]);
  
  const [openCollectionDialog, setOpenCollectionDialog] = useState(false);
  const [openFDDialog, setOpenFDDialog] = useState(false);
  const [societyMembers, setSocietyMembers] = useState<SocietyMember[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  
  // Force refresh the reports after adding new data
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Forms
  const collectionForm = useForm<CollectionFormValues>({
    resolver: zodResolver(collectionFormSchema),
    defaultValues: {
      member_id: '',
      amount: 0,
      payment_method: '',
      reference_number: '',
      transaction_date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
      category: 'maintenance',
      comment: '', // Default value for comment
    },
  });

  const fdForm = useForm<FDFormValues>({
    resolver: zodResolver(fdFormSchema),
    defaultValues: {
      bank_name: '',
      account_number: '',
      amount: 0,
      interest_rate: 0,
      source_of_funds: '',
      fd_date: format(new Date(), 'yyyy-MM-dd'),
      maturity_date: format(new Date(new Date().setFullYear(new Date().getFullYear() + 1)), 'yyyy-MM-dd'),
      reference_number: '',
      comments: '',
    },
  });

  // Fetch society members when society changes
  useEffect(() => {
    if (!selectedSociety) return;
    
    const fetchSocietyMembers = async () => {
      setIsLoadingMembers(true);
      try {
        const { data, error } = await supabase
          .from('society_members')
          .select('id, flat_number, flat_owner_name, tenant_name, member_type')
          .eq('society_id', selectedSociety)
          .eq('status', 'active');
          
        if (error) {
          throw error;
        }
        
        const formattedMembers: SocietyMember[] = data.map(member => {
          // Determine the appropriate name based on member type
          const name = member.member_type === 'tenant' ? member.tenant_name : member.flat_owner_name;
          return {
            id: member.id,
            flat_number: member.flat_number || '',
            member_name: name || '',
            display_name: `${name || 'Unknown'} - ${member.flat_number || 'No flat'}`
          };
        });
        
        setSocietyMembers(formattedMembers);
      } catch (error) {
        console.error('Error fetching society members:', error);
        toast({
          variant: "destructive",
          title: "Failed to fetch society members",
          description: "Please try again later."
        });
      } finally {
        setIsLoadingMembers(false);
      }
    };
    
    fetchSocietyMembers();
  }, [selectedSociety]);

  // Fetch available months from collection data for the selected society
  useEffect(() => {
    if (!selectedSociety) {
      setMonthOptions([]);
      return;
    }
    const fetchMonths = async () => {
      // Get all collection dates for the selected society
      const { data, error } = await supabase
        .from('collection_report')
        .select('collection_date')
        .eq('society_id', selectedSociety);

      // Extract unique months in YYYY-MM format from data
      const monthsSet = new Set<string>();
      if (!error && data) {
        data.forEach((item: { collection_date: string }) => {
          if (item.collection_date) {
            const month = item.collection_date.slice(0, 7); // YYYY-MM
            monthsSet.add(month);
          }
        });
      }

      // Always include at least last 5 months (including current)
      const today = new Date();
      for (let i = 0; i < 5; i++) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const monthStr = format(d, 'yyyy-MM');
        monthsSet.add(monthStr);
      }

      // Sort months descending (latest first)
      const monthsArr = Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
      const options = monthsArr.map(monthStr => {
        const [year, month] = monthStr.split('-').map(Number);
        const date = new Date(year, month - 1, 1);
        return {
          value: monthStr,
          label: format(date, 'MMMM yyyy')
        };
      });
      setMonthOptions(options);
    };
    fetchMonths();
  }, [selectedSociety, refreshTrigger]);

  // Handle monthly selection
  const handleMonthChange = (selectedMonth: string) => {
    setMonth(selectedMonth);
    
    // Calculate start and end date from the selected month
    const [year, monthNum] = selectedMonth.split('-').map(Number);
    const startDate = new Date(year, monthNum - 1, 1);
    
    // Get the last day of the month
    const endDate = new Date(year, monthNum, 0);
    
    setStartDate(format(startDate, 'yyyy-MM-dd'));
    setEndDate(format(endDate, 'yyyy-MM-dd'));
  };

  const renderTabIcon = (tabName: string) => {
    switch (tabName) {
      case 'expense':
        return <FileChartColumn className="h-5 w-5" />;
      case 'collection':
        return <FileSpreadsheet className="h-5 w-5" />;
      case 'fd':
        return <FileChartPie className="h-5 w-5" />;
      default:
        return null;
    }
  };

  // Handle member selection
  const handleMemberSelection = (memberId: string) => {
    const selectedMember = societyMembers.find(member => member.id === memberId);
    if (selectedMember) {
      // Pre-fill description field with member information
      collectionForm.setValue('description', `Collection from ${selectedMember.member_name} (${selectedMember.flat_number})`);
    }
  };

  // Submit handlers
  const onSubmitCollection = async (values: CollectionFormValues) => {
    if (!selectedSociety || !user) {
      toast({
        variant: "destructive",
        title: "You must select a society first"
      });
      return;
    }

    try {
      const selectedMember = societyMembers.find(member => member.id === values.member_id);
      
      if (!selectedMember) {
        toast({
          variant: "destructive",
          title: "Invalid member selection"
        });
        return;
      }
      
      const newCollection = {
        flat_number: selectedMember.flat_number || '', // Flat number is required
        member_name: selectedMember.member_name || '', // Member name is required
        collection_type: values.category, // Use category as collection_type
        description: values.description || '', // Description is required
        amount: values.amount, // Amount is required
        payment_method: values.payment_method || '', // Payment method is required
        reference: values.reference_number || '', // Reference is required
        collection_date: values.transaction_date, // Collection date is required
        society_id: selectedSociety, // Society ID is required
      };

      console.log('Submitting collection:', newCollection);

      const { error } = await supabase
        .from('collection_report') // Use the "collection_report" API
        .insert(newCollection);

      if (error) {
        console.error('Error uploading collection:', error);
        toast({
          variant: "destructive",
          title: "Failed to upload collection",
          description: error.message
        });
        return;
      }

      toast({
        title: "Collection added successfully"
      });
      collectionForm.reset();
      setOpenCollectionDialog(false);
      // Refresh the report
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Unexpected error adding collection:', error);
      toast({
        variant: "destructive",
        title: "An unexpected error occurred while adding the collection"
      });
    }
  };

  const onSubmitFD = async (values: FDFormValues) => {
    if (!selectedSociety || !user) {
      toast.error('You must select a society first');
      return;
    }

    try {
      await financeService.addFD({
        societyId: selectedSociety,
        amount: values.amount,
        description: `FD: ${values.bank_name} - ${values.account_number}`,
        transactionDate: values.fd_date,
        bankName: values.bank_name,
        accountNumber: values.account_number,
        interestRate: values.interest_rate,
        maturityDate: values.maturity_date,
        referenceNumber: values.reference_number,
        sourceOfFunds: values.source_of_funds,
        comments: values.comments
      });
      
      toast.success('FD added successfully');
      fdForm.reset();
      setOpenFDDialog(false);
      // Refresh the report
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error adding FD:', error);
      toast.error('Failed to add FD');
    }
  };

  const renderFormattedDate = (date: string) => {
    try {
      return format(new Date(date), 'dd-MMM-yy'); // Format date as DD-MMM-YY
    } catch {
      return date; // Fallback to raw date if formatting fails
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
          <CardTitle className="text-xl font-semibold">
            Society Financial Reports
          </CardTitle>
          
          {/* Society selector
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <Select
              value={selectedSociety || ''}
              onValueChange={onSocietyChange}
            >
              <SelectTrigger className="w-full sm:w-[200px] flex items-center gap-2">
                <Building className="h-4 w-4" />
                <SelectValue placeholder="Select Society" />
              </SelectTrigger>
              <SelectContent>
                {societies
                  .filter((society) => society.id && society.id.trim() !== '')
                  .map((society) => (
                    <SelectItem key={society.id} value={society.id}>
                      {society.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div> */}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Date range selector */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Button 
                variant={dateRange === 'monthly' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setDateRange('monthly')}
                className="flex items-center gap-1"
              >
                <CalendarDays className="h-4 w-4" />
                Monthly
              </Button>
              <Button 
                variant={dateRange === 'custom' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setDateRange('custom')}
                className="flex items-center gap-1"
              >
                <CalendarRange className="h-4 w-4" />
                Custom Range
              </Button>
            </div>
            
            <div className="w-full sm:w-auto flex flex-wrap gap-2">
              {dateRange === 'monthly' ? (
                <Select
                  value={month}
                  onValueChange={handleMonthChange}
                  disabled={monthOptions.length === 0}
                >
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue placeholder={monthOptions.length === 0 ? "No data" : "Select Month"} />
                  </SelectTrigger>
                  <SelectContent>
                    {monthOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">From:</span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="rounded-md border border-input px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">To:</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="rounded-md border border-input px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
          
          {/* Report tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="flex justify-between items-center mb-4">
              <TabsList className="grid w-full max-w-md grid-cols-3">
                <TabsTrigger value="expense" className="flex items-center gap-2">
                  {renderTabIcon('expense')}
                  <span className="hidden sm:inline">Society Transactions</span>
                  <span className="sm:hidden">Transactions</span>
                </TabsTrigger>
                <TabsTrigger value="collection" className="flex items-center gap-2">
                  {renderTabIcon('collection')}
                  <span className="hidden sm:inline">Collection Report</span>
                  <span className="sm:hidden">Collection</span>
                </TabsTrigger>
                <TabsTrigger value="fd" className="flex items-center gap-2">
                  {renderTabIcon('fd')}
                  <span className="hidden sm:inline">FD Details</span>
                  <span className="sm:hidden">FD</span>
                </TabsTrigger>
              </TabsList>
              
              {/* Add buttons for remaining tabs */}
              {activeTab === 'collection' && (
                <Dialog open={openCollectionDialog} onOpenChange={setOpenCollectionDialog}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="ml-2">
                      <Plus className="h-4 w-4 mr-1" /> Add New Collection
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Collection</DialogTitle>
                    </DialogHeader>
                    
                    <Form {...collectionForm}>
                      <form onSubmit={collectionForm.handleSubmit(onSubmitCollection)} className="space-y-4">
                        <FormField
                          control={collectionForm.control}
                          name="member_id"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Member</FormLabel>
                              <Select
                                onValueChange={(value) => {
                                  field.onChange(value);
                                  handleMemberSelection(value);
                                }}
                                value={field.value}
                                disabled={isLoadingMembers || societyMembers.length === 0}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder={isLoadingMembers ? "Loading members..." : "Select member"} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {societyMembers.length === 0 ? (
                                    <SelectItem value="no-members" disabled>No members found</SelectItem>
                                  ) : (
                                    societyMembers
                                      .filter((member) => member.id && member.id.trim() !== '')
                                      .map((member) => (
                                        <SelectItem key={member.id} value={member.id}>
                                          {member.display_name}
                                        </SelectItem>
                                      ))
                                  )}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={collectionForm.control}
                          name="category"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Collection Type</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select collection type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="maintenance">Maintenance</SelectItem>
                                  <SelectItem value="repairs">Major Repairs</SelectItem>
                                  <SelectItem value="sinking">Sinking Fund</SelectItem>
                                  <SelectItem value="parking">Parking</SelectItem>
                                  <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={collectionForm.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={collectionForm.control}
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
                          control={collectionForm.control}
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
                                  <SelectItem value="cash">Cash</SelectItem>
                                  <SelectItem value="cheque">Cheque</SelectItem>
                                  <SelectItem value="bank transfer">Bank Transfer</SelectItem>
                                  <SelectItem value="upi">UPI</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={collectionForm.control}
                          name="reference_number"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Reference/Cheque Number</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={collectionForm.control}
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
                          control={collectionForm.control}
                          name="comment"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Comment</FormLabel>
                              <FormControl>
                                <Textarea {...field} placeholder="Add any additional comments (optional)" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <Button type="submit" className="w-full">Add Collection</Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              )}
              
              {activeTab === 'fd' && (
                <Dialog open={openFDDialog} onOpenChange={setOpenFDDialog}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="ml-2">
                      <Plus className="h-4 w-4 mr-1" /> Add FD
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Fixed Deposit</DialogTitle>
                    </DialogHeader>
                    
                    <Form {...fdForm}>
                      <form onSubmit={fdForm.handleSubmit(onSubmitFD)} className="space-y-4">
                        <FormField
                          control={fdForm.control}
                          name="bank_name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Bank Name</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={fdForm.control}
                          name="account_number"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Account Number</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={fdForm.control}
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
                          control={fdForm.control}
                          name="interest_rate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Interest Rate (%)</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" min="0" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={fdForm.control}
                          name="source_of_funds"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Source of Funds</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={fdForm.control}
                            name="fd_date"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>FD Date</FormLabel>
                                <FormControl>
                                  <Input type="date" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={fdForm.control}
                            name="maturity_date"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Maturity Date</FormLabel>
                                <FormControl>
                                  <Input type="date" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        
                        <FormField
                          control={fdForm.control}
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
                        
                        <FormField
                          control={fdForm.control}
                          name="comments"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Comments</FormLabel>
                              <FormControl>
                                <Textarea {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <Button type="submit" className="w-full">Add Fixed Deposit</Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              )}
            </div>

            <TabsContent value="expense">
              <SocietyExpenseReport
                societyId={selectedSociety || ''}
                startDate={renderFormattedDate(startDate)} // Format start date
                endDate={renderFormattedDate(endDate)} // Format end date
                refreshKey={refreshTrigger}
              />
            </TabsContent>
            
            <TabsContent value="collection">
              <CollectionReport
                societyId={selectedSociety || ''}
                startDate={renderFormattedDate(startDate)} // Format start date
                endDate={renderFormattedDate(endDate)} // Format end date
                refreshKey={refreshTrigger}
              />
            </TabsContent>
            
            <TabsContent value="fd">
              <FDDetailsReport
                societyId={selectedSociety || ''}
                startDate={renderFormattedDate(startDate)} // Format start date
                endDate={renderFormattedDate(endDate)} // Format end date
                refreshKey={refreshTrigger}
              />
            </TabsContent>
          </Tabs>
        </div>
      </CardContent>
    </Card>
  );
};

export default ReportsSection;
