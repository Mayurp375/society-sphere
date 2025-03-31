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

const formSchema = z.object({
  title: z.string().min(5, { message: "Title must be at least 5 characters" }),
  description: z.string().min(10, { message: "Description must be at least 10 characters" }),
  category: z.string().min(1, { message: "Category is required" }),
  priority: z.string().min(1, { message: "Priority is required" }),
  society_id: z.string().nullable(),
  location_of_issue: z.string().min(1, { message: "Location of issue is required" }),
  wing_no: z.string().optional(),
  flat_no: z.string().optional(),
});

const TicketsPage = () => {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<TicketType[]>([]);
  const [societies, setSocieties] = useState<{ id: string; name: string }[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const isAdmin = user?.role === UserRole.ADMIN;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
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
      
      if (!isAdmin && user?.role !== UserRole.MANAGER) {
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
      const { data, error } = await getSocietiesTable()
        .select('id, name')
        .eq('status', 'active');
      
      if (error) throw error;
      
      setSocieties(data || []);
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

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      
      const { error } = await getTicketsTable()
        .insert({
          title: values.title,
          description: values.description,
          category: values.category,
          priority: values.priority,
          society_id: values.society_id,
          created_by: user?.id || '',
          location_of_issue: values.location_of_issue,
          wing_no: values.wing_no || null,
          flat_no: values.flat_no || null,
        });
      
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
              <Card key={ticket.id} className="overflow-hidden">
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
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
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
                  control={form.control}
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
                control={form.control}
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
    </PageLayout>
  );
};

export default TicketsPage;
