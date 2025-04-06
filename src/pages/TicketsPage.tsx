
import { useState, useEffect } from 'react';
import { Ticket, Plus, MessageCircle, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import PageLayout from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase, getSocietiesTable, getTicketsTable } from '@/integrations/supabase/client';
import { Ticket as TicketType } from '@/lib/database.types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer";

// Define the base schema with fields common to all roles
const baseFormSchema = {
  title: z.string().min(5, { message: "Title must be at least 5 characters" }),
  description: z.string().min(10, { message: "Description must be at least 10 characters" }),
  location_of_issue: z.string().min(1, { message: "Location of issue is required" }),
  wing_no: z.string().optional(),
  flat_no: z.string().optional(),
};

// Member form schema only includes the base fields
const memberFormSchema = z.object(baseFormSchema);

// Admin form schema extends the base schema with additional fields
const adminFormSchema = z.object({
  ...baseFormSchema,
  category: z.string().min(1, { message: "Category is required" }),
  priority: z.string().min(1, { message: "Priority is required" }),
  society_id: z.string().nullable(),
});

// Separate types for member and admin forms
type MemberFormValues = z.infer<typeof memberFormSchema>;
type AdminFormValues = z.infer<typeof adminFormSchema>;

const TicketsPage = () => {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<TicketType[]>([]);
  const [societies, setSocieties] = useState<{ id: string; name: string }[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketType | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.MANAGER;
  const isMember = user?.role === UserRole.SCT || user?.role === UserRole.COMMITTEE || user?.role === UserRole.MEMBER;

  // Use the admin form for admin users and member form for members
  const adminForm = useForm<AdminFormValues>({
    resolver: zodResolver(adminFormSchema),
    defaultValues: {
      title: '',
      description: '',
      category: '',
      priority: 'medium',
      society_id: null,
      location_of_issue: '',
      wing_no: '',
      flat_no: '',
    },
  });

  const memberForm = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: {
      title: '',
      description: '',
      location_of_issue: '',
      wing_no: '',
      flat_no: '',
    },
  });

  // Use the appropriate form based on user role
  const form = isAdmin ? adminForm : memberForm;

  const fetchTickets = async () => {
    try {
      setIsLoading(true);
      
      let query = getTicketsTable()
        .select(`
          *,
          creator:created_by(id, name),
          assignee:assigned_to(id, name),
          society:society_id(id, name)
        `);
      
      if (!isAdmin) {
        query = query.eq('created_by', user?.id || '');
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      setTickets(data || []);
      setFilteredTickets(data || []);
    } catch (error: any) {
      console.error('Error fetching tickets:', error);
      toast.error('Failed to fetch tickets');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSocieties = async () => {
    try {
      if (isMember && user?.societyId) {
        const { data, error } = await getSocietiesTable()
          .select('id, name')
          .eq('id', user.societyId)
          .eq('status', 'active');
        
        if (error) throw error;
        
        setSocieties(data || []);
      } else {
        const { data, error } = await getSocietiesTable()
          .select('id, name')
          .eq('status', 'active');
        
        if (error) throw error;
        
        setSocieties(data || []);
      }
    } catch (error: any) {
      console.error('Error fetching societies:', error);
    }
  };

  useEffect(() => {
    fetchTickets();
    fetchSocieties();
  }, [isAdmin, user?.id]);

  useEffect(() => {
    if (statusFilter === 'all') {
      setFilteredTickets(tickets);
    } else {
      setFilteredTickets(tickets.filter(ticket => ticket.status === statusFilter));
    }
  }, [statusFilter, tickets]);

  // Handle form submission with proper typing
  const onSubmit = async (values: MemberFormValues | AdminFormValues) => {
    try {
      setIsLoading(true);
      
      // Create the base ticket data
      const ticketData: any = {
        title: values.title,
        description: values.description,
        created_by: user?.id || '',
        location_of_issue: values.location_of_issue,
        wing_no: values.wing_no || null,
        flat_no: values.flat_no || null,
      };
      
      if (isAdmin) {
        // For admin form, add the admin-specific fields
        const adminValues = values as AdminFormValues;
        ticketData.category = adminValues.category;
        ticketData.priority = adminValues.priority;
        ticketData.society_id = adminValues.society_id;
      } 
      else if (isMember && user?.societyId) {
        // For member form, set default values
        ticketData.society_id = user.societyId;
        ticketData.category = 'pending';
        ticketData.priority = 'medium';
      }
      
      const { error } = await getTicketsTable().insert(ticketData);
      
      if (error) throw error;
      
      toast.success('Ticket created successfully');
      form.reset();
      setIsDialogOpen(false);
      fetchTickets();
    } catch (error: any) {
      console.error('Error creating ticket:', error);
      toast.error(error.message || 'Failed to create ticket');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTicketClick = (ticket: TicketType) => {
    setSelectedTicket(ticket);
    setIsDrawerOpen(true);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-amber-100 text-amber-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-blue-100 text-blue-800';
      case 'in-progress':
        return 'bg-purple-100 text-purple-800';
      case 'resolved':
        return 'bg-green-100 text-green-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <PageLayout title="Tickets" icon={<Ticket className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <p className="text-muted-foreground">
            Submit and track support tickets for your community.
          </p>
          
          <div className="flex flex-wrap items-center gap-2">
            <Select onValueChange={setStatusFilter} defaultValue="all">
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tickets</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
            
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Ticket
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Tickets</h3>
            <div className="text-3xl font-bold text-primary">{tickets.length}</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Open Tickets</h3>
            <div className="text-3xl font-bold text-blue-500">
              {tickets.filter(t => t.status === 'open').length}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Resolved Tickets</h3>
            <div className="text-3xl font-bold text-green-500">
              {tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length}
            </div>
          </div>
        </div>
        
        {filteredTickets.length === 0 ? (
          <div className="bg-card rounded-lg border p-16 text-center">
            <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Tickets Found</h3>
            <p className="text-muted-foreground mb-4">
              {statusFilter === 'all' 
                ? 'You have no tickets yet. Create a new ticket to get started.' 
                : `No tickets with "${statusFilter}" status found.`}
            </p>
            <Button onClick={() => setIsDialogOpen(true)}>Create Ticket</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTickets.map(ticket => (
              <Card key={ticket.id} className="overflow-hidden cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => handleTicketClick(ticket)}>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle>{ticket.title}</CardTitle>
                      <CardDescription className="mt-1">
                        Reported by {(ticket as any).creator?.name || 'Unknown'}
                      </CardDescription>
                    </div>
                    <Badge className={getStatusColor(ticket.status)}>
                      {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-card-foreground">{ticket.description}</p>
                </CardContent>
                <CardFooter className="border-t pt-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                    <div className="flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      {formatDate(ticket.created_at)}
                    </div>
                    <span>•</span>
                    <div className="flex items-center">
                      <span className={`px-2 py-1 rounded-full ${getPriorityColor(ticket.priority)}`}>
                        {ticket.priority}
                      </span>
                    </div>
                    <span>•</span>
                    <div>{ticket.category}</div>
                    
                    {ticket.society_id && (
                      <>
                        <span>•</span>
                        <div>{(ticket as any).society?.name || 'Unknown Society'}</div>
                      </>
                    )}
                  </div>
                  
                  {isAdmin && (
                    <Button variant="outline" size="sm" className="ml-auto">
                      Manage
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Ticket</DialogTitle>
            <DialogDescription>
              Submit a new ticket for assistance or resolution.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter ticket title" />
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
                      <Textarea 
                        {...field} 
                        placeholder="Describe the issue in detail" 
                        rows={3}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {isAdmin && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={adminForm.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select 
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="maintenance">Maintenance</SelectItem>
                              <SelectItem value="utility">Utility</SelectItem>
                              <SelectItem value="security">Security</SelectItem>
                              <SelectItem value="cleanliness">Cleanliness</SelectItem>
                              <SelectItem value="noise">Noise Complaint</SelectItem>
                              <SelectItem value="parking">Parking</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={adminForm.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority</FormLabel>
                          <Select 
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="low">Low</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="high">High</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={adminForm.control}
                    name="society_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Society (Optional)</FormLabel>
                        <Select 
                          value={field.value || undefined}
                          onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a society (optional)" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">Not Society Specific</SelectItem>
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
                </>
              )}
              
              <FormField
                control={form.control}
                name="location_of_issue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location of Issue</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter location of the issue" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="wing_no"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Wing Number (Optional)</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Wing/Building No." />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="flat_no"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Flat Number (Optional)</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Flat No." />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              {isMember && user?.societyId && (
                <div className="text-sm bg-blue-50 text-blue-800 p-2 rounded">
                  Your ticket will be automatically assigned to your society.
                </div>
              )}
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Creating...' : 'Create Ticket'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      <Drawer open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
        <DrawerContent>
          <div className="mx-auto w-full max-w-3xl">
            <DrawerHeader>
              <DrawerTitle className="text-xl font-semibold">{selectedTicket?.title}</DrawerTitle>
              <DrawerDescription>
                Ticket #{selectedTicket?.id?.substring(0, 8)}
              </DrawerDescription>
            </DrawerHeader>
            
            {selectedTicket && (
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <Badge className={getStatusColor(selectedTicket.status)}>
                    {selectedTicket.status.charAt(0).toUpperCase() + selectedTicket.status.slice(1)}
                  </Badge>
                  <span className={`px-2 py-1 rounded-full text-sm ${getPriorityColor(selectedTicket.priority)}`}>
                    {selectedTicket.priority}
                  </span>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Description</h3>
                    <p className="mt-1">{selectedTicket.description}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">Category</h3>
                      <p className="mt-1 capitalize">
                        {selectedTicket.category === 'pending' ? 'Pending Category' : selectedTicket.category}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">Location</h3>
                      <p className="mt-1">{selectedTicket.location_of_issue || 'Not specified'}</p>
                    </div>
                    
                    {selectedTicket.wing_no && (
                      <div>
                        <h3 className="text-sm font-medium text-muted-foreground">Wing/Building</h3>
                        <p className="mt-1">{selectedTicket.wing_no}</p>
                      </div>
                    )}
                    
                    {selectedTicket.flat_no && (
                      <div>
                        <h3 className="text-sm font-medium text-muted-foreground">Flat Number</h3>
                        <p className="mt-1">{selectedTicket.flat_no}</p>
                      </div>
                    )}
                    
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">Created By</h3>
                      <p className="mt-1">{(selectedTicket as any).creator?.name || 'Unknown'}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">Created On</h3>
                      <p className="mt-1">{formatDate(selectedTicket.created_at)}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">Society</h3>
                      <p className="mt-1">{(selectedTicket as any).society?.name || 'Not Specified'}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">Assigned To</h3>
                      <p className="mt-1">{(selectedTicket as any).assignee?.name || 'Not Assigned'}</p>
                    </div>
                  </div>
                  
                  {isAdmin && (
                    <div className="pt-4">
                      <h3 className="text-sm font-medium mb-2">Manage Ticket</h3>
                      <div className="flex space-x-2">
                        {selectedTicket.status === 'open' && (
                          <Button size="sm" variant="outline">
                            Mark In Progress
                          </Button>
                        )}
                        
                        {(selectedTicket.status === 'open' || selectedTicket.status === 'in-progress') && (
                          <Button size="sm" variant="outline" className="text-green-600">
                            Mark Resolved
                          </Button>
                        )}
                        
                        {selectedTicket.status === 'resolved' && (
                          <Button size="sm" variant="outline" className="text-gray-600">
                            Close Ticket
                          </Button>
                        )}
                        
                        <Button size="sm" variant="outline" className="text-blue-600 ml-auto">
                          Assign
                        </Button>
                        
                        {selectedTicket.category === 'pending' && (
                          <Button size="sm" variant="outline" className="text-amber-600">
                            Set Category
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <DrawerFooter>
              <DrawerClose asChild>
                <Button variant="outline">Close</Button>
              </DrawerClose>
            </DrawerFooter>
          </div>
        </DrawerContent>
      </Drawer>
    </PageLayout>
  );
};

export default TicketsPage;
