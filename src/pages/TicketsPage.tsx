import { useState, useEffect } from 'react';
import { Ticket, Plus, MessageCircle, Clock, MapPin } from 'lucide-react';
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
  const [editingTicket, setEditingTicket] = useState<TicketType | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.MANAGER;
  const isMember = user?.role === UserRole.SCT || user?.role === UserRole.COMMITTEE || user?.role === UserRole.MEMBER;
  
  const canEditTickets = isAdmin;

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
          creator:created_by(id, name,email,phone),
          assignee:assigned_to(id, name),
          society:society_id(id, name)
        `);
      
      // Apply filtering based on user role and permissions
      if (user?.role === UserRole.ADMIN && user.branchId) {
        // Admin: Filter by branch ID (get all tickets from societies belonging to the branch)
        const { data: societyIds } = await getSocietiesTable()
          .select('id')
          .eq('branch_id', user.branchId);
          
        if (societyIds && societyIds.length > 0) {
          query = query.in('society_id', societyIds.map(s => s.id));
        }
      } else if (user?.role === UserRole.MANAGER) {
        // Manager: Get tickets from societies they have access to
        const { data: managedSocieties } = await getSocietiesTable()
          .select('id')
          .eq('manager_id', user?.id || '');
          
        if (managedSocieties && managedSocieties.length > 0) {
          query = query.in('society_id', managedSocieties.map(s => s.id));
        } else {
          // If manager doesn't have any societies, show nothing
          setTickets([]);
          setFilteredTickets([]);
          setIsLoading(false);
          return;
        }
      } else if (user?.societyId) {
        // Member/SCT/Committee: Only show tickets from their society
        query = query.eq('society_id', user.societyId);
      } else {
        // If not admin/manager and no society ID, only show tickets created by the user
        query = query.eq('created_by', user?.id || '');
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      console.log('Fetched tickets:', data?.length || 0);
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
        // For members, just fetch their specific society
        const { data, error } = await getSocietiesTable()
          .select('id, name')
          .eq('id', user.societyId)
          .eq('status', 'active');
        
        if (error) throw error;
        setSocieties(data || []);
      } else if (user?.role === UserRole.MANAGER) {
        // For managers, fetch societies they manage
        const { data, error } = await getSocietiesTable()
          .select('id, name')
          .eq('manager_id', user.id)
          .eq('status', 'active');
        
        if (error) throw error;
        setSocieties(data || []);
      } else if (user?.role === UserRole.ADMIN && user.branchId) {
        // For admins, fetch societies in their branch
        const { data, error } = await getSocietiesTable()
          .select('id, name')
          .eq('branch_id', user.branchId)
          .eq('status', 'active');
        
        if (error) throw error;
        setSocieties(data || []);
      } else {
        // Super admin can see all societies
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

  useEffect(() => {
    if (editingTicket) {
      if (isAdmin) {
        adminForm.reset({
          title: editingTicket.title,
          description: editingTicket.description,
          category: editingTicket.category,
          priority: editingTicket.priority,
          society_id: editingTicket.society_id,
          location_of_issue: editingTicket.location_of_issue || '',
          wing_no: editingTicket.wing_no || '',
          flat_no: editingTicket.flat_no || '',
        });
      } else {
        memberForm.reset({
          title: editingTicket.title,
          description: editingTicket.description,
          location_of_issue: editingTicket.location_of_issue || '',
          wing_no: editingTicket.wing_no || '',
          flat_no: editingTicket.flat_no || '',
        });
      }
    }
  }, [editingTicket, isAdmin]);

  // Handle form submission with proper typing
  const onSubmit = async (values: MemberFormValues | AdminFormValues) => {
    try {
      setIsLoading(true);
      
      // Create the base ticket data
      const ticketData: any = {
        title: values.title,
        description: values.description,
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
      
      if (editingTicket) {
        // Update existing ticket
        const { error } = await getTicketsTable().update(ticketData).eq('id', editingTicket.id);
        
        if (error) throw error;
        
        toast.success('Ticket updated successfully');
      } else {
        // Create new ticket
        ticketData.created_by = user?.id || '';
        
        const { error } = await getTicketsTable().insert(ticketData);
        
        if (error) throw error;
        
        toast.success('Ticket created successfully');
      }
      
      form.reset();
      setIsDialogOpen(false);
      setEditingTicket(null);
      fetchTickets();
    } catch (error: any) {
      console.error('Error saving ticket:', error);
      toast.error(error.message || 'Failed to save ticket');
    } finally {
      setIsLoading(false);
    }
  };

  const onEditTicket = (ticket: TicketType) => {
    setEditingTicket(ticket);
    setIsDialogOpen(true);
  };

  const onDeleteTicket = async (ticketId: string) => {
    if (!confirm('Are you sure you want to delete this ticket?')) return;

    try {
      setIsLoading(true);
      const { error } = await getTicketsTable().delete().eq('id', ticketId);

      if (error) throw error;

      toast.success('Ticket deleted successfully');
      fetchTickets();
    } catch (error: any) {
      console.error('Error deleting ticket:', error);
      toast.error(error.message || 'Failed to delete ticket');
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
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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

  const isOpenTicket = (status: string) => {
    return status === 'open' || status === 'in-progress';
  };

  return (
    <PageLayout title="Tickets" icon={<Ticket className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            Submit and track support tickets for your community.
          </p>
          
          <div className="flex items-center gap-2">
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
            
            <Button onClick={() => { setEditingTicket(null); setIsDialogOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Ticket
            </Button>
          </div>
        </div>
        
        {/* Stats cards section - same style as EventsPage */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Tickets</h3>
            <div className="text-3xl font-bold text-primary">{tickets.length}</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Open Tickets</h3>
            <div className="text-3xl font-bold text-blue-500">
              {tickets.filter(t => isOpenTicket(t.status)).length}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Resolved Tickets</h3>
            <div className="text-3xl font-bold text-green-500">
              {tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length}
            </div>
          </div>
        </div>
        
        {/* Open Tickets Table - styled like EventsPage */}
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Open Tickets</h3>
          {filteredTickets.filter(ticket => isOpenTicket(ticket.status)).length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No open tickets found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Ticket No</th>
                    <th className="text-left py-2 font-medium">Date</th>
                    <th className="text-left py-2 font-medium">Title</th>
                    <th className="text-left py-2 font-medium">Location</th>
                    <th className="text-left py-2 font-medium">Creator</th>
                    <th className="text-left py-2 font-medium">Priority</th>
                    <th className="text-left py-2 font-medium">Status</th>
                    {isAdmin && <th className="text-left py-2 font-medium">Society</th>}
                    {canEditTickets && <th className="text-left py-2 font-medium"></th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets
                    .filter(ticket => isOpenTicket(ticket.status))
                    .sort((a, b) => new Date(a.created_at || '').getTime() - new Date(b.created_at || '').getTime())
                    .map(ticket => (
                      <tr key={ticket.id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-3">{ticket.id.substring(0, 8)}</td>
                        <td className="py-3">{formatDate(ticket.created_at)}</td>
                        <td className="py-3">
                          <a
                            href="#"
                            onClick={(e) => { e.preventDefault(); handleTicketClick(ticket); }}
                            className="hover:underline text-primary"
                          >
                            {ticket.title}
                          </a>
                        </td>
                        <td className="py-3">{ticket.flat_no + ',' + ticket.wing_no + ',' + ticket.location_of_issue || 'Not specified'}</td>
                        <td className="py-3">
                          <div>
                            <div className="font-medium">{(ticket as any).creator?.name || '-'}</div>
                            <div className="text-xs text-muted-foreground">{(ticket as any).creator?.email || '-'}</div>
                            <div className="text-xs text-muted-foreground">{(ticket as any).creator?.phone || '-'}</div>
                          </div>
                        </td>
                        <td className="py-3">
                          {canEditTickets ? (
                            <Select
                              value={ticket.priority}
                              onValueChange={async (value) => {
                                try {
                                  await getTicketsTable().update({ priority: value }).eq('id', ticket.id);
                                  fetchTickets();
                                  toast.success('Priority updated successfully');
                                } catch (error) {
                                  console.error('Error updating priority:', error);
                                  toast.error('Failed to update priority');
                                }
                              }}
                            >
                              <SelectTrigger className="h-8 w-[100px]">
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className={`inline-block px-2 py-1 rounded-full text-xs ${getPriorityColor(ticket.priority)}`}>
                              {ticket.priority}
                            </span>
                          )}
                        </td>
                        <td className="py-3">
                          {canEditTickets ? (
                            <Select
                              value={ticket.status}
                              onValueChange={async (value) => {
                                try {
                                  await getTicketsTable().update({ status: value }).eq('id', ticket.id);
                                  fetchTickets();
                                  toast.success('Status updated successfully');
                                } catch (error) {
                                  console.error('Error updating status:', error);
                                  toast.error('Failed to update status');
                                }
                              }}
                            >
                              <SelectTrigger className="h-8 w-[120px]">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="open">Open</SelectItem>
                                <SelectItem value="in-progress">In Progress</SelectItem>
                                <SelectItem value="resolved">Resolved</SelectItem>
                                <SelectItem value="closed">Closed</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className={`inline-block px-2 py-1 rounded-full text-xs ${getStatusColor(ticket.status)}`}>
                              {ticket.status}
                            </span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="py-3">
                            {(ticket as any).society?.name || 'General Ticket'}
                          </td>
                        )}
                        {canEditTickets && (
                          <td className="py-3">
                            {/* Replace with 3-dot menu for actions */}
                            <div className="relative">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={(e) => {
                                  e.preventDefault();
                                  // Show a dropdown or menu here as per your UI library
                                  // For now, just show Edit/Delete inline for demo
                                  // You can replace this with a real dropdown menu
                                  const menu = e.currentTarget.nextSibling as HTMLElement;
                                  if (menu) menu.classList.toggle('hidden');
                                }}
                              >
                                <span className="sr-only">Actions</span>
                                <svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20">
                                  <circle cx="4" cy="10" r="2" />
                                  <circle cx="10" cy="10" r="2" />
                                  <circle cx="16" cy="10" r="2" />
                                </svg>
                              </Button>
                              <div className="absolute right-0 mt-2 w-28 bg-white border rounded shadow-lg z-10 hidden">
                                <button
                                  className="block w-full text-left px-4 py-2 hover:bg-muted"
                                  onClick={() => onEditTicket(ticket)}
                                >
                                  Edit
                                </button>
                                <button
                                  className="block w-full text-left px-4 py-2 text-red-600 hover:bg-muted"
                                  onClick={() => onDeleteTicket(ticket.id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        
        {/* Closed/Resolved Tickets Table - styled like EventsPage */}
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Resolved Tickets</h3>
          {filteredTickets.filter(ticket => !isOpenTicket(ticket.status)).length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No resolved tickets found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Ticket No</th>
                    <th className="text-left py-2 font-medium">Title</th>
                    {isAdmin && <th className="text-left py-2 font-medium">Society</th>}
                    <th className="text-left py-2 font-medium">Date</th>
                    <th className="text-left py-2 font-medium">Location</th>
                    <th className="text-left py-2 font-medium">Priority</th>
                    <th className="text-left py-2 font-medium">Status</th>
                    {/* Add new column for Creator Info */}
                    <th className="text-left py-2 font-medium">Creator</th>
                    {canEditTickets && <th className="text-left py-2 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets
                    .filter(ticket => !isOpenTicket(ticket.status))
                    .sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime())
                    .map(ticket => (
                      <tr key={ticket.id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-3">{ticket.id.substring(0, 8)}</td>
                        <td className="py-3">
                          <a
                            href="#"
                            onClick={(e) => { e.preventDefault(); handleTicketClick(ticket); }}
                            className="hover:underline text-primary"
                          >
                            {ticket.title}
                          </a>
                        </td>
                        {isAdmin && (
                          <td className="py-3">
                            {(ticket as any).society?.name || 'General Ticket'}
                          </td>
                        )}
                        <td className="py-3">{formatDate(ticket.created_at)}</td>
                        <td className="py-3">{ticket.location_of_issue || 'Not specified'}</td>
                        <td className="py-3">
                          {canEditTickets ? (
                            <Select
                              value={ticket.priority}
                              onValueChange={async (value) => {
                                try {
                                  await getTicketsTable().update({ priority: value }).eq('id', ticket.id);
                                  fetchTickets();
                                  toast.success('Priority updated successfully');
                                } catch (error) {
                                  console.error('Error updating priority:', error);
                                  toast.error('Failed to update priority');
                                }
                              }}
                            >
                              <SelectTrigger className="h-8 w-[100px]">
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className={`inline-block px-2 py-1 rounded-full text-xs ${getPriorityColor(ticket.priority)}`}>
                              {ticket.priority}
                            </span>
                          )}
                        </td>
                        <td className="py-3">
                          {canEditTickets ? (
                            <Select
                              value={ticket.status}
                              onValueChange={async (value) => {
                                try {
                                  await getTicketsTable().update({ status: value }).eq('id', ticket.id);
                                  fetchTickets();
                                  toast.success('Status updated successfully');
                                } catch (error) {
                                  console.error('Error updating status:', error);
                                  toast.error('Failed to update status');
                                }
                              }}
                            >
                              <SelectTrigger className="h-8 w-[120px]">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="open">Open</SelectItem>
                                <SelectItem value="in-progress">In Progress</SelectItem>
                                <SelectItem value="resolved">Resolved</SelectItem>
                                <SelectItem value="closed">Closed</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className={`inline-block px-2 py-1 rounded-full text-xs ${getStatusColor(ticket.status)}`}>
                              {ticket.status}
                            </span>
                          )}
                        </td>
                        {/* Creator Info column */}
                        <td className="py-3">
                          <div>
                            <div className="font-medium">{(ticket as any).creator?.name || '-'}</div>
                            <div className="text-xs text-muted-foreground">{(ticket as any).creator?.email || '-'}</div>
                            <div className="text-xs text-muted-foreground">{(ticket as any).creator?.phone || '-'}</div>
                          </div>
                        </td>
                        {canEditTickets && (
                          <td className="py-3">
                            <div className="flex space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onEditTicket(ticket)}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => onDeleteTicket(ticket.id)}
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Dialog for creating/editing tickets */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTicket ? 'Edit Ticket' : 'Create New Ticket'}</DialogTitle>
            <DialogDescription>
              {editingTicket ? 'Update the ticket details.' : 'Submit a new ticket for assistance or resolution.'}
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              {/* Form fields - keep the same structure as before */}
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
                  {isLoading ? 'Saving...' : editingTicket ? 'Save Changes' : 'Create Ticket'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Drawer for ticket details */}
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
                    <div className="pt-4 border-t">
                      <h3 className="text-sm font-medium mb-2">Manage Ticket</h3>
                      <div className="flex flex-wrap gap-2">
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
                        
                        <Button size="sm" variant="outline" className="text-blue-600">
                          Assign
                        </Button>
                        
                        {selectedTicket.category === 'pending' && (
                          <Button size="sm" variant="outline" className="text-amber-600">
                            Set Category
                          </Button>
                        )}
                        
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="text-primary"
                          onClick={() => {
                            setIsDrawerOpen(false);
                            onEditTicket(selectedTicket);
                          }}
                        >
                          Edit
                        </Button>
                        
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="text-red-600"
                          onClick={() => {
                            setIsDrawerOpen(false);
                            onDeleteTicket(selectedTicket.id);
                          }}
                        >
                          Delete
                        </Button>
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
