
import { useState, useEffect } from 'react';
import { Calendar, Plus, Clock, MapPin, Phone, Trash, Edit } from 'lucide-react';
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
import { supabase, getSocietiesTable, getEventsTable } from '@/integrations/supabase/client';
import { Event, Contact } from '@/lib/database.types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { format, parseISO } from 'date-fns';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Event form schema
const formSchema = z.object({
  title: z.string().min(2, { message: "Title must be at least 2 characters" }),
  description: z.string().min(10, { message: "Description must be at least 10 characters" }),
  society_id: z.string().nullable(),
  location: z.string().min(3, { message: "Location must be at least 3 characters" }),
  start_date: z.string().min(1, { message: "Start date is required" }),
  end_date: z.string().min(1, { message: "End date is required" }),
  recipients: z.array(z.string()).min(1, { message: "Select at least one recipient" }),
});

// Contact form schema
const contactFormSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
  type: z.string().min(1, { message: "Contact type is required" }),
  designation: z.string().optional(),
  address: z.string().optional(),
  society_id: z.string().optional(),
  is_emergency: z.boolean().default(true),
});

// Extended Contact type with society data included
interface ExtendedContact extends Contact {
  society?: {
    id: string;
    name: string;
  } | null;
}

const contactTypes = [
  'Emergency',
  'Security',
  'Maintenance',
  'Plumber',
  'Electrician',
  'Carpenter',
  'Painter',
  'Housekeeping',
  'Medical',
  'Fire',
  'Police',
  'Ambulance',
  'Other',
];

const EventsPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("events");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);
  const [isDeleteContactDialogOpen, setIsDeleteContactDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [contacts, setContacts] = useState<ExtendedContact[]>([]);
  const [societies, setSocieties] = useState<{ id: string; name: string }[]>([]);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [editingContact, setEditingContact] = useState<ExtendedContact | null>(null);
  const [selectedContact, setSelectedContact] = useState<ExtendedContact | null>(null);

  // For date and time selection
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState<string>("12:00");
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<string>("13:00");

  const isAdmin = user?.role === UserRole.ADMIN;
  const isAdminOrManagerOrSCT = [UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT].includes(user?.role as UserRole);
  const isSCTOrCommitteeOrRegular = [UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER].includes(user?.role as UserRole);

  const canEditEvents = user?.role === UserRole.ADMIN || user?.role === UserRole.SCT;
  const canManageContacts = user?.role === UserRole.ADMIN || user?.role === UserRole.SCT;

  // Event form
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      society_id: user?.role === UserRole.SCT ? user.societyId : null,
      location: '',
      start_date: '',
      end_date: '',
      recipients: [],
    },
  });

  // Contact form
  const contactForm = useForm<z.infer<typeof contactFormSchema>>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: '',
      phone: '',
      type: 'Emergency',
      designation: '',
      address: '',
      society_id: user?.role === UserRole.SCT ? user.societyId : '',
      is_emergency: true,
    }
  });

  // Combine date and time
  const combineDateAndTime = (date: Date | null, timeStr: string): string => {
    if (!date) return '';
    
    const [hours, minutes] = timeStr.split(':').map(num => parseInt(num));
    const newDate = new Date(date);
    newDate.setHours(hours, minutes, 0, 0);
    return newDate.toISOString();
  };

  // Fetch events
  const fetchEvents = async () => {
    try {
      setIsLoading(true);
      let query = getEventsTable()
        .select(`
          *,
          society:society_id(id, name),
          creator:created_by(id, name)
        `);

      // Apply filtering based on user role and permissions
      if (user?.role === UserRole.ADMIN && user.branchId) {
        // Admin: Filter by branch ID (get all events from societies belonging to the branch)
        const { data: societyIds } = await getSocietiesTable()
          .select('id')
          .eq('branch_id', user.branchId);

        if (societyIds && societyIds.length > 0) {
          query = query.in('society_id', societyIds.map(s => s.id));
        }
      } else if (user?.role === UserRole.MANAGER) {
        // Manager: Get events from societies they have access to
        const { data: managedSocieties } = await getSocietiesTable()
          .select('id')
          .eq('manager_id', user?.id || '');

        if (managedSocieties && managedSocieties.length > 0) {
          query = query.in('society_id', managedSocieties.map(s => s.id));
        } else {
          // If manager doesn't have any societies, show nothing
          setEvents([]);
          setIsLoading(false);
          return;
        }
      } else if (user?.societyId) {
        // Member/SCT/Committee: Only show events from their society
        query = query.eq('society_id', user.societyId);
      } else if (user?.role !== UserRole.SUPER_ADMIN) {
        // If not admin/manager/super admin and no society ID, only show events created by the user
        query = query.eq('created_by', user?.id || '');
      }

      const { data, error } = await query;

      if (error) throw error;

      console.log('Fetched events:', data?.length || 0);
      setEvents(data || []);
    } catch (error: any) {
      console.error('Error fetching events:', error);
      toast.error('Failed to fetch events');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch contacts from the emergency-contacts edge function
  const fetchContacts = async () => {
    try {
      setIsLoading(true);
      
      const response = await supabase.functions.invoke('emergency-contacts', {
        method: 'GET',
      });
      
      if (!response.data || response.error) {
        throw new Error(response.error?.message || 'Failed to fetch contacts');
      }
      
      console.log('Fetched contacts:', response.data.contacts?.length || 0);
      setContacts(response.data.contacts || []);
    } catch (error: any) {
      console.error('Error fetching contacts:', error);
      toast.error('Failed to fetch contacts');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch societies
  const fetchSocieties = async () => {
    try {
      if (user?.role === UserRole.SCT && user.societyId) {
        // For SCT members, just fetch their specific society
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

  // Event handling
  const onEditEvent = (event: Event) => {
    setEditingEvent(event);

    // Parse the event dates for editing
    const startDateTime = new Date(event.start_date);
    setStartDate(startDateTime);
    setStartTime(format(startDateTime, 'HH:mm'));
    
    const endDateTime = new Date(event.end_date);
    setEndDate(endDateTime);
    setEndTime(format(endDateTime, 'HH:mm'));
    
    setIsDialogOpen(true);
  };

  const onDeleteEvent = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event?')) return;

    try {
      setIsLoading(true);
      const { error } = await getEventsTable().delete().eq('id', eventId);

      if (error) throw error;

      toast.success('Event deleted successfully');
      fetchEvents();
    } catch (error: any) {
      console.error('Error deleting event:', error);
      toast.error(error.message || 'Failed to delete event');
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      
      // Combine the date and time values
      const finalStartDate = combineDateAndTime(startDate, startTime);
      const finalEndDate = combineDateAndTime(endDate, endTime);
      
      if (!startDate || !endDate) {
        toast.error('Please select both start and end dates');
        setIsLoading(false);
        return;
      }

      if (editingEvent) {
        // Update existing event
        const { error } = await getEventsTable()
          .update({
            title: values.title,
            description: values.description,
            society_id: values.society_id,
            location: values.location,
            start_date: finalStartDate,
            end_date: finalEndDate,
            recipients: values.recipients,
          })
          .eq('id', editingEvent.id);

        if (error) throw error;

        toast.success('Event updated successfully');
      } else {
        // Create new event
        const { error } = await getEventsTable()
          .insert({
            title: values.title,
            description: values.description,
            society_id: values.society_id,
            location: values.location,
            start_date: finalStartDate,
            end_date: finalEndDate,
            created_by: user?.id || '',
            recipients: values.recipients,
          });

        if (error) throw error;

        toast.success('Event added successfully');
      }

      form.reset();
      setStartDate(null);
      setStartTime("12:00");
      setEndDate(null);
      setEndTime("13:00");
      setIsDialogOpen(false);
      setEditingEvent(null);
      fetchEvents();
    } catch (error: any) {
      console.error('Error saving event:', error);
      toast.error(error.message || 'Failed to save event');
    } finally {
      setIsLoading(false);
    }
  };

  // Contact handling
  const onEditContact = (contact: ExtendedContact) => {
    setEditingContact(contact);
    contactForm.reset({
      name: contact.name,
      phone: contact.phone,
      type: contact.type,
      designation: contact.designation || '',
      address: contact.address || '',
      society_id: contact.society_id || '',
      is_emergency: contact.is_emergency,
    });
    setIsContactDialogOpen(true);
  };

  const onDeleteContact = (contact: ExtendedContact) => {
    setSelectedContact(contact);
    setIsDeleteContactDialogOpen(true);
  };

  const confirmDeleteContact = async () => {
    if (!selectedContact) return;
    
    try {
      setIsLoading(true);
      
      const response = await supabase.functions.invoke('emergency-contacts', {
        method: 'DELETE',
        body: { id: selectedContact.id }
      });
      
      if (response.error) {
        throw new Error(response.error.message);
      }
      
      toast.success('Contact deleted successfully');
      setIsDeleteContactDialogOpen(false);
      fetchContacts();
    } catch (error: any) {
      console.error('Error deleting contact:', error);
      toast.error(error.message || 'Failed to delete contact');
    } finally {
      setIsLoading(false);
    }
  };

  const onContactSubmit = async (values: z.infer<typeof contactFormSchema>) => {
    try {
      setIsLoading(true);
      console.log('Submitting contact values:', values);

      // Add created_by field
      const contactData = {
        ...values,
        created_by: user?.id,
      };
      
      let response;
      
      if (editingContact) {
        // Update existing contact
        response = await supabase.functions.invoke('emergency-contacts', {
          method: 'PUT',
          body: { ...contactData, id: editingContact.id }
        });
        
        if (response.error) {
          throw new Error(response.error.message);
        }
        
        toast.success('Contact updated successfully');
      } else {
        // Create new contact
        response = await supabase.functions.invoke('emergency-contacts', {
          method: 'POST',
          body: contactData,
        });
        
        if (response.error) {
          throw new Error(response.error.message);
        }
        
        toast.success('Contact added successfully');
      }
      
      contactForm.reset();
      setIsContactDialogOpen(false);
      setEditingContact(null);
      fetchContacts();
    } catch (error: any) {
      console.error('Error saving contact:', error);
      toast.error(error.message || 'Failed to save contact');
    } finally {
      setIsLoading(false);
    }
  };

  // Unchanged useEffect hooks
  useEffect(() => {
    if (editingEvent) {
      form.reset({
        title: editingEvent.title,
        description: editingEvent.description,
        society_id: editingEvent.society_id,
        location: editingEvent.location,
        start_date: editingEvent.start_date,
        end_date: editingEvent.end_date,
        recipients: editingEvent.recipients || [],
      });
    }
  }, [editingEvent]);

  // Reset contact form when editing contact changes
  useEffect(() => {
    if (editingContact) {
      contactForm.reset({
        name: editingContact.name,
        phone: editingContact.phone,
        type: editingContact.type,
        designation: editingContact.designation || '',
        address: editingContact.address || '',
        society_id: editingContact.society_id || '',
        is_emergency: editingContact.is_emergency,
      });
    }
  }, [editingContact]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isUpcoming = (dateString: string) => {
    return new Date(dateString) > new Date();
  };

  const getRecipientOptions = () => {
    const options = [
      { value: 'manager', label: 'Managers' },
      { value: 'sct', label: 'SCT Members' },
      { value: 'committee', label: 'Committee Members' },
      { value: 'member', label: 'Regular Members' },
      { value: 'all', label: 'All Society Members' },
    ];

    if (user?.role === UserRole.ADMIN) {
      return options;
    } else if (user?.role === UserRole.MANAGER) {
      return options.filter(option => option.value !== 'manager');
    } else if (user?.role === UserRole.SCT) {
      return options.filter(option => !['manager', 'sct'].includes(option.value));
    } else {
      return options.filter(option => !['manager', 'sct', 'committee'].includes(option.value));
    }
  };

  // Load data on component mount
  useEffect(() => {
    fetchEvents();
    fetchContacts();
    if (isAdminOrManagerOrSCT) {
      fetchSocieties();
    }
  }, [isAdminOrManagerOrSCT, user]);

  // Reset form when dialog closes
  useEffect(() => {
    if (!isDialogOpen) {
      if (!editingEvent) {
        setStartDate(null);
        setStartTime("12:00");
        setEndDate(null);
        setEndTime("13:00");
      }
    }
  }, [isDialogOpen]);

  // Group contacts by type
  const groupedContacts = contacts.reduce((groups, contact) => {
    const group = groups[contact.type] || [];
    group.push(contact);
    groups[contact.type] = group;
    return groups;
  }, {} as Record<string, ExtendedContact[]>);

  return (
    <PageLayout title={activeTab === "events" ? "Events" : "Contacts"} icon={<Calendar className="h-6 w-6" />}>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="mt-4 space-y-6">
          {/* Events content */}
          <div className="bg-card rounded-lg border p-4 flex justify-between items-center">
            <p className="text-muted-foreground">
              View and manage events across all societies.
            </p>

            {isAdminOrManagerOrSCT && (
              <Button onClick={() => setIsDialogOpen(true)} className="bg-primary hover:bg-primary/90">
                <Plus className="h-4 w-4 mr-2" />
                Add Event
              </Button>
            )}
          </div>

          {/* Stats cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-medium text-sm text-muted-foreground mb-2">Total Events</h3>
                <div className="text-3xl font-bold text-primary">{events.length}</div>
              </CardContent>
            </Card>
            
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-medium text-sm text-muted-foreground mb-2">Upcoming Events</h3>
                <div className="text-3xl font-bold text-green-500">
                  {events.filter(e => isUpcoming(e.start_date)).length}
                </div>
              </CardContent>
            </Card>
            
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-medium text-sm text-muted-foreground mb-2">Past Events</h3>
                <div className="text-3xl font-bold text-amber-500">
                  {events.filter(e => !isUpcoming(e.start_date)).length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Upcoming Events table */}
          <Card className="border shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="h-5 w-5 text-primary" />
                <h3 className="font-medium text-lg">Upcoming Events</h3>
              </div>
              
              {events.filter(event => isUpcoming(event.start_date)).length === 0 ? (
                <div className="text-center p-8 text-muted-foreground bg-muted/20 rounded-md">
                  No upcoming events found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 font-medium">Title</th>
                        {!isSCTOrCommitteeOrRegular && <th className="text-left py-3 px-4 font-medium">Society</th>}
                        <th className="text-left py-3 px-4 font-medium">Date</th>
                        <th className="text-left py-3 px-4 font-medium">Location</th>
                        {canEditEvents && <th className="text-left py-3 px-4 font-medium">Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {events
                        .filter(event => isUpcoming(event.start_date))
                        .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
                        .map(event => (
                          <tr key={event.id} className="border-b last:border-0 hover:bg-muted/50">
                            <td className="py-3 px-4">{event.title}</td>
                            {!isSCTOrCommitteeOrRegular && (
                              <td className="py-3 px-4">
                                {(event as any).society?.name || 'General Event'}
                              </td>
                            )}
                            <td className="py-3 px-4">
                              <div className="flex items-center">
                                <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                                {formatDate(event.start_date)}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center">
                                <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
                                {event.location}
                              </div>
                            </td>
                            {canEditEvents && (
                              <td className="py-3 px-4">
                                <div className="flex space-x-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onEditEvent(event)}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => onDeleteEvent(event.id)}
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
            </CardContent>
          </Card>

          {/* Past Events table */}
          <Card className="border shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="h-5 w-5 text-amber-500" />
                <h3 className="font-medium text-lg">Past Events</h3>
              </div>
              
              {events.filter(event => !isUpcoming(event.start_date)).length === 0 ? (
                <div className="text-center p-8 text-muted-foreground bg-muted/20 rounded-md">
                  No past events found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 font-medium">Title</th>
                        {!isSCTOrCommitteeOrRegular && <th className="text-left py-3 px-4 font-medium">Society</th>}
                        <th className="text-left py-3 px-4 font-medium">Date</th>
                        <th className="text-left py-3 px-4 font-medium">Location</th>
                        <th className="text-left py-3 px-4 font-medium">Status</th>
                        {canEditEvents && <th className="text-left py-3 px-4 font-medium">Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {events
                        .filter(event => !isUpcoming(event.start_date))
                        .sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime())
                        .map(event => (
                          <tr key={event.id} className="border-b last:border-0 hover:bg-muted/50">
                            <td className="py-3 px-4">{event.title}</td>
                            {!isSCTOrCommitteeOrRegular && (
                              <td className="py-3 px-4">
                                {(event as any).society?.name || 'General Event'}
                              </td>
                            )}
                            <td className="py-3 px-4">
                              <div className="flex items-center">
                                <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                                {formatDate(event.start_date)}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center">
                                <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
                                {event.location}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                                event.status === 'completed'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}>
                                {event.status || 'past'}
                              </span>
                            </td>
                            {canEditEvents && (
                              <td className="py-3 px-4">
                                <div className="flex space-x-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onEditEvent(event)}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => onDeleteEvent(event.id)}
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
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contacts" className="mt-4 space-y-6">
          {/* Contacts content */}
          <div className="bg-card rounded-lg border p-4 flex justify-between items-center">
            <p className="text-muted-foreground">
              View and manage important contacts for your society and community.
            </p>

            {canManageContacts && (
              <Button onClick={() => {
                setEditingContact(null);
                contactForm.reset({
                  name: '',
                  phone: '',
                  type: 'Emergency',
                  designation: '',
                  address: '',
                  society_id: user?.role === UserRole.SCT ? user.societyId : '',
                  is_emergency: true,
                });
                setIsContactDialogOpen(true);
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Add Contact
              </Button>
            )}
          </div>

          {/* Contact stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-2">Emergency Contacts</h3>
              <div className="text-3xl font-bold text-red-500">
                {contacts.filter(c => c.is_emergency).length}
              </div>
            </div>
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-2">Service Contacts</h3>
              <div className="text-3xl font-bold text-blue-500">
                {contacts.filter(c => !c.is_emergency).length}
              </div>
            </div>
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-2">Total Contacts</h3>
              <div className="text-3xl font-bold text-primary">{contacts.length}</div>
            </div>
          </div>

          {/* Contact list */}
          {Object.keys(groupedContacts).length === 0 ? (
            <div className="bg-card rounded-lg border p-8 text-center">
              <p className="text-muted-foreground">No contacts found. Add contacts to get started.</p>
            </div>
          ) : (
            Object.keys(groupedContacts).map((type) => (
              <div key={type} className="bg-card rounded-lg border p-6">
                <h3 className="font-medium mb-4">{type} Contacts</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {groupedContacts[type].map((contact) => (
                    <div 
                      key={contact.id} 
                      className={`relative rounded-lg border p-4 hover:shadow-md transition-shadow ${
                        contact.is_emergency ? 'border-red-200 bg-red-50' : 'border-blue-200 bg-blue-50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center">
                          <div className={`p-2 rounded-full ${
                            contact.is_emergency ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                          }`}>
                            <Phone className="h-5 w-5" />
                          </div>
                          <div className="ml-3">
                            <h4 className="font-medium text-base">{contact.name}</h4>
                            {contact.designation && (
                              <p className="text-sm text-muted-foreground">{contact.designation}</p>
                            )}
                          </div>
                        </div>
                        
                        {canManageContacts && (
                          <div className="flex space-x-1">
                            <Button variant="ghost" size="sm" onClick={() => onEditContact(contact)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onDeleteContact(contact)}>
                              <Trash className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      <div className="mt-3 pt-3 border-t">
                        <a 
                          href={`tel:${contact.phone}`} 
                          className="flex items-center text-primary hover:underline"
                        >
                          <Phone className="h-4 w-4 mr-2" />
                          {contact.phone}
                        </a>
                        
                        {contact.address && (
                          <p className="text-sm text-muted-foreground mt-1 truncate">
                            {contact.address}
                          </p>
                        )}
                        
                        {contact.society && (
                          <div className="mt-2">
                            <span className="inline-block px-2 py-1 text-xs bg-primary/10 text-primary rounded">
                              {contact.society.name}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Event Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingEvent ? 'Edit Event' : 'Create New Event'}</DialogTitle>
            <DialogDescription>
              {editingEvent ? 'Update the event details.' : 'Schedule a new event for your community.'}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              {/* Form fields */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Event Title</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter event title" />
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
                      <Textarea {...field} placeholder="Describe the event" rows={3} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="society_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society (Optional)</FormLabel>
                    {user?.role === UserRole.SCT ? (
                      <div className="text-sm font-medium text-muted-foreground">
                        {societies.find((society) => society.id === user.societyId)?.name || 'Unknown Society'}
                      </div>
                    ) : (
                      <Select
                        value={field.value || undefined}
                        onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a society (optional)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-background">
                          {societies.map((society) => (
                            <SelectItem key={society.id} value={society.id}>
                              {society.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="recipients"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Send To</FormLabel>
                    <div className="space-y-2 border rounded-md p-4">
                      {getRecipientOptions().map((option) => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <Checkbox
                            id={`recipient-${option.value}`}
                            checked={field.value.includes(option.value)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                field.onChange([...field.value, option.value]);
                              } else {
                                field.onChange(
                                  field.value.filter((value) => value !== option.value)
                                );
                              }
                            }}
                          />
                          <label
                            htmlFor={`recipient-${option.value}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {option.label}
                          </label>
                        </div>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <div className="flex items-center border rounded-md focus-within:ring-1 focus-within:ring-ring">
                        <MapPin className="h-4 w-4 ml-3 text-muted-foreground" />
                        <Input {...field} placeholder="Event location" className="border-0 focus-visible:ring-0" />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                {/* Start Date Picker with Month/Year selection */}
                <div>
                  <FormLabel>Start Date</FormLabel>
                  <div className="border rounded-md p-2">
                    <DatePicker
                      selected={startDate}
                      onChange={(date: Date | null) => {
                        setStartDate(date);
                        if (date) {
                          const isoString = combineDateAndTime(date, startTime);
                          form.setValue("start_date", isoString);
                        }
                      }}
                      className="w-full border-0 focus-visible:ring-0"
                      dateFormat="dd MMM yyyy"
                      showMonthDropdown
                      showYearDropdown
                      dropdownMode="select"
                      placeholderText="Select date"
                    />
                  </div>
                  {form.formState.errors.start_date && (
                    <p className="text-sm font-medium text-destructive mt-1">{form.formState.errors.start_date.message}</p>
                  )}
                </div>

                {/* Start Time Input */}
                <div>
                  <FormLabel>Start Time</FormLabel>
                  <div className="border rounded-md p-2">
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => {
                        setStartTime(e.target.value);
                        if (startDate) {
                          const isoString = combineDateAndTime(startDate, e.target.value);
                          form.setValue("start_date", isoString);
                        }
                      }}
                      className="w-full border-0 focus-visible:ring-0"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* End Date Picker with Month/Year selection */}
                <div>
                  <FormLabel>End Date</FormLabel>
                  <div className="border rounded-md p-2">
                    <DatePicker
                      selected={endDate}
                      onChange={(date: Date | null) => {
                        setEndDate(date);
                        if (date) {
                          const isoString = combineDateAndTime(date, endTime);
                          form.setValue("end_date", isoString);
                        }
                      }}
                      className="w-full border-0 focus-visible:ring-0"
                      dateFormat="dd MMM yyyy"
                      showMonthDropdown
                      showYearDropdown
                      dropdownMode="select"
                      placeholderText="Select date"
                    />
                  </div>
                  {form.formState.errors.end_date && (
                    <p className="text-sm font-medium text-destructive mt-1">{form.formState.errors.end_date.message}</p>
                  )}
                </div>

                {/* End Time Input */}
                <div>
                  <FormLabel>End Time</FormLabel>
                  <div className="border rounded-md p-2">
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => {
                        setEndTime(e.target.value);
                        if (endDate) {
                          const isoString = combineDateAndTime(endDate, e.target.value);
                          form.setValue("end_date", isoString);
                        }
                      }}
                      className="w-full border-0 focus-visible:ring-0"
                    />
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading} className="bg-primary hover:bg-primary/90">
                  {isLoading ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Contact Dialog */}
      <Dialog open={isContactDialogOpen} onOpenChange={setIsContactDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingContact ? 'Edit Contact' : 'Add New Contact'}</DialogTitle>
            <DialogDescription>
              {editingContact ? 'Update contact information.' : 'Add a new contact to your directory.'}
            </DialogDescription>
          </DialogHeader>
          
          <Form {...contactForm}>
            <form onSubmit={contactForm.handleSubmit(onContactSubmit)} className="space-y-4 py-4">
              <FormField
                control={contactForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter contact name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={contactForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter phone number" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={contactForm.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Type</FormLabel>
                    <Select 
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select contact type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {contactTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={contactForm.control}
                name="designation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Designation (Optional)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter designation" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={contactForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address (Optional)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter address" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {isAdmin && (
                <FormField
                  control={contactForm.control}
                  name="society_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Society (Optional)</FormLabel>
                      <Select 
                        value={field.value || ""}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a society (optional)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="all_societies">All Societies</SelectItem>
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
              )}
              
              <FormField
                control={contactForm.control}
                name="is_emergency"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>
                        Mark as Emergency Contact
                      </FormLabel>
                      <DialogDescription>
                        Emergency contacts will be highlighted in the directory
                      </DialogDescription>
                    </div>
                  </FormItem>
                )}
              />
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsContactDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (editingContact ? 'Updating...' : 'Adding...') : (editingContact ? 'Update Contact' : 'Add Contact')}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Contact Confirmation Dialog */}
      <Dialog open={isDeleteContactDialogOpen} onOpenChange={setIsDeleteContactDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Contact</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this contact? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            {selectedContact && (
              <div className="mb-4">
                <p><strong>Name:</strong> {selectedContact.name}</p>
                <p><strong>Phone:</strong> {selectedContact.phone}</p>
                <p><strong>Type:</strong> {selectedContact.type}</p>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteContactDialogOpen(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDeleteContact} disabled={isLoading}>
                {isLoading ? 'Deleting...' : 'Delete Contact'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default EventsPage;
