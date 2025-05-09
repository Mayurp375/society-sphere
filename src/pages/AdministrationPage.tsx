
import { Settings } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '@/components/layout/PageLayout';
import LedgerReportSection from '@/components/finance/LedgerReportSection';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin, Download, Trash2, Edit, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DatePicker } from '@/components/ui/datepicker';
import { format } from 'date-fns';
import * as z from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createClient } from '@supabase/supabase-js';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';

const SUPABASE_URL = "https://dilmngwacsleokakpxol.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpbG1uZ3dhY3NsZW9rYWtweG9sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMzNTM5OTgsImV4cCI6MjA1ODkyOTk5OH0.5j3TtGwUYprmorlLxqCQRGerAFdEtjIoe03EwesI8W0";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Define schemas for different report types
const expenseSchema = z.object({
  society_id: z.string().nonempty("Society is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  date: z.date(),
  description: z.string().nonempty("Description is required"),
  category: z.string().nonempty("Category is required"),
  payment_method: z.string().nonempty("Payment method is required"),
  reference_number: z.string().optional(),
});

const collectionSchema = z.object({
  society_id: z.string().nonempty("Society is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  collection_date: z.date(),
  reference: z.string().optional(),
  payment_method: z.string().nonempty("Payment method is required"),
  flat_number: z.string().nonempty("Flat number is required"),
  member_name: z.string().nonempty("Member name is required"),
  collection_type: z.string().nonempty("Collection type is required"),
  description: z.string().nonempty("Description is required"),
});

const fdSchema = z.object({
  society_id: z.string().nonempty("Society is required"),
  interest_rate: z.coerce.number().min(0, "Interest rate cannot be negative"),
  fd_date: z.date(),
  maturity_date: z.date(),
  bank_name: z.string().nonempty("Bank name is required"),
  account_number: z.string().nonempty("Account number is required"),
  source_of_funds: z.string().nonempty("Source of funds is required"),
  reference_number: z.string().optional(),
  comments: z.string().optional(),
});

// Helper function to get API endpoint based on API URL
const getAPIEndpoint = () => {
  const apiUrl = `${SUPABASE_URL}/functions/v1/emergency-contacts/financial-reports`;
  return apiUrl;
};

const AdministrationPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("expenses");
  const [reports, setReports] = useState([]);
  const [societies, setSocieties] = useState([]);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  
  // Get form based on active tab
  const expenseForm = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      society_id: user?.societyId || "",
      amount: "",
      date: new Date(),
      description: "",
      category: "",
      payment_method: "",
      reference_number: "",
    },
  });
  
  const collectionForm = useForm({
    resolver: zodResolver(collectionSchema),
    defaultValues: {
      society_id: user?.societyId || "",
      amount: "",
      collection_date: new Date(),
      reference: "",
      payment_method: "",
      flat_number: "",
      member_name: "",
      collection_type: "maintenance",
      description: "",
    },
  });
  
  const fdForm = useForm({
    resolver: zodResolver(fdSchema),
    defaultValues: {
      society_id: user?.societyId || "",
      interest_rate: "",
      fd_date: new Date(),
      maturity_date: new Date(),
      bank_name: "",
      account_number: "",
      source_of_funds: "",
      reference_number: "",
      comments: "",
    },
  });
  
  const getActiveForm = () => {
    switch (activeTab) {
      case "expenses":
        return expenseForm;
      case "collections":
        return collectionForm;
      case "fd_details":
        return fdForm;
      default:
        return expenseForm;
    }
  };
  
  // Fetch societies for dropdown
  useEffect(() => {
    const fetchSocieties = async () => {
      try {
        let query = supabase.from('societies').select('id, name');
        
        if (user?.role === 'MANAGER') {
          query = query.eq('manager_id', user.id);
        } else if (['MEMBER', 'TENANT', 'COMMITTEE', 'SCT'].includes(user?.role || '') && user?.societyId) {
          query = query.eq('id', user.societyId);
        }
        
        const { data, error } = await query;
        if (error) throw error;
        setSocieties(data || []);
      } catch (error) {
        console.error('Error fetching societies:', error);
        toast({
          title: "Error fetching societies",
          description: error.message,
          variant: "destructive",
        });
      }
    };
    
    fetchSocieties();
  }, [user]);
  
  // Fetch reports based on active tab
  useEffect(() => {
    fetchReports();
  }, [activeTab, user]);
  
  const fetchReports = async () => {
    try {
      setIsLoading(true);
      const reportType = getReportType();
      const apiUrl = getAPIEndpoint();
      
      // Get auth token for API call
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      if (!token) {
        console.error("No access token available");
        return;
      }
      
      // Build URL with query params
      const url = new URL(apiUrl);
      url.searchParams.append("reportType", reportType);
      url.searchParams.append("role", user?.role || "");
      
      if (user?.societyId) {
        url.searchParams.append("societyId", user.societyId);
      }
      
      if (user?.branchId) {
        url.searchParams.append("branchId", user.branchId.toString());
      }
      
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch reports: ${response.statusText}`);
      }
      
      const data = await response.json();
      setReports(data.reports || []);
    } catch (error) {
      console.error("Error fetching reports:", error);
      toast({
        title: "Error fetching reports",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const getReportType = () => {
    switch (activeTab) {
      case "expenses":
        return "society_expense";
      case "collections":
        return "collection";
      case "fd_details":
        return "fd_details";
      default:
        return "society_expense";
    }
  };
  
  const handleAddReport = async (data) => {
    try {
      setIsLoading(true);
      const reportType = getReportType();
      const apiUrl = getAPIEndpoint();
      
      // Get auth token for API call
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      if (!token) {
        console.error("No access token available");
        return;
      }
      
      // Format dates based on report type
      const formattedData = { ...data };
      
      if (reportType === "society_expense" && formattedData.date) {
        formattedData.date = format(formattedData.date, "yyyy-MM-dd");
      } else if (reportType === "collection" && formattedData.collection_date) {
        formattedData.collection_date = format(formattedData.collection_date, "yyyy-MM-dd");
      } else if (reportType === "fd_details") {
        if (formattedData.fd_date) {
          formattedData.fd_date = format(formattedData.fd_date, "yyyy-MM-dd");
        }
        if (formattedData.maturity_date) {
          formattedData.maturity_date = format(formattedData.maturity_date, "yyyy-MM-dd");
        }
      }
      
      // Add user id as created_by
      formattedData.created_by = user.id;
      
      // Build URL with query params
      const url = new URL(apiUrl);
      url.searchParams.append("reportType", reportType);
      
      const response = await fetch(url.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(formattedData),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to create report: ${response.statusText}`);
      }
      
      toast({
        title: "Report created",
        description: "The report has been created successfully.",
      });
      
      setOpenAddDialog(false);
      fetchReports();
      getActiveForm().reset();
    } catch (error) {
      console.error("Error creating report:", error);
      toast({
        title: "Error creating report",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleEditReport = async (data) => {
    try {
      if (!selectedReport) return;
      
      setIsLoading(true);
      const reportType = getReportType();
      const apiUrl = getAPIEndpoint();
      
      // Get auth token for API call
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      if (!token) {
        console.error("No access token available");
        return;
      }
      
      // Format dates based on report type
      const formattedData = { ...data };
      
      if (reportType === "society_expense" && formattedData.date) {
        formattedData.date = format(formattedData.date, "yyyy-MM-dd");
      } else if (reportType === "collection" && formattedData.collection_date) {
        formattedData.collection_date = format(formattedData.collection_date, "yyyy-MM-dd");
      } else if (reportType === "fd_details") {
        if (formattedData.fd_date) {
          formattedData.fd_date = format(formattedData.fd_date, "yyyy-MM-dd");
        }
        if (formattedData.maturity_date) {
          formattedData.maturity_date = format(formattedData.maturity_date, "yyyy-MM-dd");
        }
      }
      
      // Build URL with query params
      const url = new URL(`${apiUrl}/${selectedReport.id}`);
      url.searchParams.append("reportType", reportType);
      
      const response = await fetch(url.toString(), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(formattedData),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to update report: ${response.statusText}`);
      }
      
      toast({
        title: "Report updated",
        description: "The report has been updated successfully.",
      });
      
      setOpenEditDialog(false);
      fetchReports();
    } catch (error) {
      console.error("Error updating report:", error);
      toast({
        title: "Error updating report",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleDeleteReport = async (id) => {
    try {
      setIsLoading(true);
      const reportType = getReportType();
      const apiUrl = getAPIEndpoint();
      
      // Get auth token for API call
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      if (!token) {
        console.error("No access token available");
        return;
      }
      
      // Build URL with query params
      const url = new URL(`${apiUrl}/${id}`);
      url.searchParams.append("reportType", reportType);
      
      const response = await fetch(url.toString(), {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to delete report: ${response.statusText}`);
      }
      
      toast({
        title: "Report deleted",
        description: "The report has been deleted successfully.",
      });
      
      fetchReports();
    } catch (error) {
      console.error("Error deleting report:", error);
      toast({
        title: "Error deleting report",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const openEditReportDialog = (report) => {
    setSelectedReport(report);
    const activeForm = getActiveForm();
    
    // Format dates for form
    const formattedReport = { ...report };
    
    if (activeTab === "expenses" && formattedReport.date) {
      formattedReport.date = new Date(formattedReport.date);
    } else if (activeTab === "collections" && formattedReport.collection_date) {
      formattedReport.collection_date = new Date(formattedReport.collection_date);
    } else if (activeTab === "fd_details") {
      if (formattedReport.fd_date) {
        formattedReport.fd_date = new Date(formattedReport.fd_date);
      }
      if (formattedReport.maturity_date) {
        formattedReport.maturity_date = new Date(formattedReport.maturity_date);
      }
    }
    
    activeForm.reset(formattedReport);
    setOpenEditDialog(true);
  };
  
  const renderExpenseForm = (form) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(activeTab === "expenses" ? (openEditDialog ? handleEditReport : handleAddReport) : undefined)} className="space-y-4">
        <FormField
          control={form.control}
          name="society_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Society</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
                disabled={!isAdminOrManager || user?.role === 'MANAGER'}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select society" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {societies.map((society) => (
                    <SelectItem key={society.id} value={society.id}>
                      {society.name}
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
                <Input type="number" step="0.01" {...field} placeholder="Enter amount" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Date</FormLabel>
              <DatePicker
                date={field.value}
                setDate={field.onChange}
              />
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
                <Textarea {...field} placeholder="Enter description" />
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
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="repairs">Repairs</SelectItem>
                  <SelectItem value="utilities">Utilities</SelectItem>
                  <SelectItem value="salaries">Salaries</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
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
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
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
                <Input {...field} placeholder="Enter reference number (optional)" />
              </FormControl>
              <FormDescription>Transaction or cheque number</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <DialogFooter>
          <Button variant="outline" type="button" onClick={() => openEditDialog ? setOpenEditDialog(false) : setOpenAddDialog(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Processing..." : (openEditDialog ? "Update" : "Create")}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
  
  const renderCollectionForm = (form) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(activeTab === "collections" ? (openEditDialog ? handleEditReport : handleAddReport) : undefined)} className="space-y-4">
        <FormField
          control={form.control}
          name="society_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Society</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
                disabled={!isAdminOrManager || user?.role === 'MANAGER'}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select society" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {societies.map((society) => (
                    <SelectItem key={society.id} value={society.id}>
                      {society.name}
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
                <Input type="number" step="0.01" {...field} placeholder="Enter amount" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="collection_date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Collection Date</FormLabel>
              <DatePicker
                date={field.value}
                setDate={field.onChange}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="flat_number"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Flat Number</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Enter flat number" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="member_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Member Name</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Enter member name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="collection_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Collection Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select collection type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="parking">Parking</SelectItem>
                  <SelectItem value="fine">Fine</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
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
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="reference"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reference</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Enter reference (optional)" />
              </FormControl>
              <FormDescription>Transaction or cheque number</FormDescription>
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
                <Textarea {...field} placeholder="Enter description" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <DialogFooter>
          <Button variant="outline" type="button" onClick={() => openEditDialog ? setOpenEditDialog(false) : setOpenAddDialog(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Processing..." : (openEditDialog ? "Update" : "Create")}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
  
  const renderFDForm = (form) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(activeTab === "fd_details" ? (openEditDialog ? handleEditReport : handleAddReport) : undefined)} className="space-y-4">
        <FormField
          control={form.control}
          name="society_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Society</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
                disabled={!isAdminOrManager || user?.role === 'MANAGER'}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select society" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {societies.map((society) => (
                    <SelectItem key={society.id} value={society.id}>
                      {society.name}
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
          name="bank_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bank Name</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Enter bank name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="account_number"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Account Number</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Enter account number" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="interest_rate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Interest Rate (%)</FormLabel>
              <FormControl>
                <Input type="number" step="0.01" {...field} placeholder="Enter interest rate" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="fd_date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>FD Date</FormLabel>
              <DatePicker
                date={field.value}
                setDate={field.onChange}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="maturity_date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Maturity Date</FormLabel>
              <DatePicker
                date={field.value}
                setDate={field.onChange}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="source_of_funds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Source of Funds</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Enter source of funds" />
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
                <Input {...field} placeholder="Enter reference number (optional)" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="comments"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Comments</FormLabel>
              <FormControl>
                <Textarea {...field} placeholder="Enter comments (optional)" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <DialogFooter>
          <Button variant="outline" type="button" onClick={() => openEditDialog ? setOpenEditDialog(false) : setOpenAddDialog(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Processing..." : (openEditDialog ? "Update" : "Create")}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
  
  const getFormForActiveTab = () => {
    const form = getActiveForm();
    
    switch (activeTab) {
      case "expenses":
        return renderExpenseForm(form);
      case "collections":
        return renderCollectionForm(form);
      case "fd_details":
        return renderFDForm(form);
      default:
        return renderExpenseForm(form);
    }
  };
  
  const renderReportTable = () => {
    if (reports.length === 0) {
      return (
        <div className="text-center py-10">
          <p className="text-muted-foreground">No reports found.</p>
        </div>
      );
    }
    
    // Render different table based on active tab
    if (activeTab === "expenses") {
      return (
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>{format(new Date(report.date), "dd/MM/yyyy")}</TableCell>
                  <TableCell>{report.description}</TableCell>
                  <TableCell>{report.category}</TableCell>
                  <TableCell>{report.amount}</TableCell>
                  <TableCell>{report.payment_method}</TableCell>
                  <TableCell>{report.reference_number || "-"}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => openEditReportDialog(report)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the report.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteReport(report.id)}>
                              {isLoading ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      );
    } else if (activeTab === "collections") {
      return (
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Member</TableHead>
                <TableHead>Flat</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>{format(new Date(report.collection_date), "dd/MM/yyyy")}</TableCell>
                  <TableCell>{report.member_name}</TableCell>
                  <TableCell>{report.flat_number}</TableCell>
                  <TableCell>{report.collection_type}</TableCell>
                  <TableCell>{report.amount}</TableCell>
                  <TableCell>{report.payment_method}</TableCell>
                  <TableCell>{report.reference || "-"}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => openEditReportDialog(report)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the report.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteReport(report.id)}>
                              {isLoading ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      );
    } else if (activeTab === "fd_details") {
      return (
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bank Name</TableHead>
                <TableHead>Account Number</TableHead>
                <TableHead>FD Date</TableHead>
                <TableHead>Maturity Date</TableHead>
                <TableHead>Interest Rate</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>{report.bank_name}</TableCell>
                  <TableCell>{report.account_number}</TableCell>
                  <TableCell>{format(new Date(report.fd_date), "dd/MM/yyyy")}</TableCell>
                  <TableCell>{format(new Date(report.maturity_date), "dd/MM/yyyy")}</TableCell>
                  <TableCell>{report.interest_rate}%</TableCell>
                  <TableCell>{report.source_of_funds}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => openEditReportDialog(report)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the report.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteReport(report.id)}>
                              {isLoading ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      );
    }
    
    return null;
  };
  
  return (
    <PageLayout title="Administration" subtitle="Manage various aspects of your society" icon={<Settings className="h-6 w-6" />}>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="collections">Collections</TabsTrigger>
          <TabsTrigger value="fd_details">FD Details</TabsTrigger>
        </TabsList>
        <div className="mt-4 flex justify-end">
          <Button onClick={() => setOpenAddDialog(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add New
          </Button>
        </div>
        <TabsContent value="expenses" className="py-4">
          {renderReportTable()}
        </TabsContent>
        <TabsContent value="collections" className="py-4">
          {renderReportTable()}
        </TabsContent>
        <TabsContent value="fd_details" className="py-4">
          {renderReportTable()}
        </TabsContent>
      </Tabs>
      
      <Dialog open={openAddDialog} onOpenChange={setOpenAddDialog}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {activeTab === "expenses" && "Add New Expense"}
              {activeTab === "collections" && "Add New Collection"}
              {activeTab === "fd_details" && "Add New FD Detail"}
            </DialogTitle>
            <DialogDescription>
              Fill in the details below to create a new record.
            </DialogDescription>
          </DialogHeader>
          {getFormForActiveTab()}
        </DialogContent>
      </Dialog>
      
      <Dialog open={openEditDialog} onOpenChange={setOpenEditDialog}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {activeTab === "expenses" && "Edit Expense"}
              {activeTab === "collections" && "Edit Collection"}
              {activeTab === "fd_details" && "Edit FD Detail"}
            </DialogTitle>
            <DialogDescription>
              Update the details below.
            </DialogDescription>
          </DialogHeader>
          {getFormForActiveTab()}
        </DialogContent>
      </Dialog>
      
      <LedgerReportSection />
    </PageLayout>
  );
};

export default AdministrationPage;
