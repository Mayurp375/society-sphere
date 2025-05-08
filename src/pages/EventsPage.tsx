import { useState, useEffect } from 'react';
import { Calendar, Plus, Clock, MapPin } from 'lucide-react';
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
import { Event } from '@/lib/database.types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

const formSchema = z.object({
  title: z.string().min(2, { message: "Title must be at least 2 characters" }),
  description: z.string().min(10, { message: "Description must be at least 10 characters" }),
  society_id: z.string().nullable(),
  location: z.string().min(3, { message: "Location must be at least 3 characters" }),
  start_date: z.string().min(1, { message: "Start date is required" }),
  start_time: z.string().min(1, { message: "Start time is required" }),
  end_date: z.string().min(1, { message: "End date is required" }),
  end_time: z.string().min(1, { message: "End time is required" }),
  recipients: z.array(z.string()).min(1, { message: "Select at least one recipient" }),
});

const applyPositiveTimeOffset = (dateString: string, timeString: string) => {
  const [hours, minutes] = timeString.split(':').map(Number);
  const date = new Date(dateString);
  date.setHours(hours + 5, minutes + 30); // Apply +5:30 offset
  return date.toISOString();
};

const applyNegativeTimeOffset = (dateString: string) => {
  const date = new Date(dateString);
  date.setHours(date.getHours() - 5, date.getMinutes() - 30); // Apply -5:30 offset
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const EventsPage = () => {
  const { user } = useAuth();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [societies, setSocieties] = useState<{ id: string; name: string }[]>([]);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN;
  const isAdminOrManagerOrSCT = [UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT].includes(user?.role as UserRole);
  const isSCTOrCommitteeOrRegular = [UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER].includes(user?.role as UserRole);

  const canEditEvents = user?.role === UserRole.ADMIN || user?.role === UserRole.SCT;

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

  const onEditEvent = (event: Event) => {
    setEditingEvent(event);
    setIsEditDialogOpen(true);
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

      const adjustedStartDate = applyPositiveTimeOffset(values.start_date, values.start_time || '00:00');
      const adjustedEndDate = applyPositiveTimeOffset(values.end_date, values.end_time || '00:00');

      if (editingEvent) {
        // Update existing event
        const { error } = await getEventsTable()
          .update({
            title: values.title,
            description: values.description,
            society_id: values.society_id,
            location: values.location,
            start_date: adjustedStartDate,
            end_date: adjustedEndDate,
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
            start_date: adjustedStartDate,
            end_date: adjustedEndDate,
            created_by: user?.id || '',
            recipients: values.recipients,
          });

        if (error) throw error;

        toast.success('Event added successfully');
      }

      form.reset();
      setIsAddDialogOpen(false);
      setEditingEvent(null);
      fetchEvents();
    } catch (error: any) {
      console.error('Error saving event:', error);
      toast.error(error.message || 'Failed to save event');
    } finally {
      setIsLoading(false);
    }
  };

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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDateWithOffset = (dateString: string) => {
    const date = new Date(dateString);
    date.setHours(date.getHours() - 5, date.getMinutes() - 30); // Apply -5:30 offset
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

  useEffect(() => {
    fetchEvents();
    if (isAdminOrManagerOrSCT) {
      fetchSocieties();
    }
  }, [isAdminOrManagerOrSCT, user]);

  const handleAddEvent = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);

      // Ensure valid time strings
      const startTime = values.start_time || '00:00';
      const endTime = values.end_time || '00:00';

      // Apply time offset
      const adjustedStartDate = applyPositiveTimeOffset(values.start_date, startTime);
      const adjustedEndDate = applyPositiveTimeOffset(values.end_date, endTime);

      // Insert event into the database
      const { data, error } = await getEventsTable().insert({
        title: values.title,
        description: values.description,
        society_id: values.society_id || null, // Handle nullable society_id
        location: values.location,
        start_date: adjustedStartDate,
        end_date: adjustedEndDate,
        created_by: user?.id || '', // Ensure created_by is set
        recipients: values.recipients,
      });

      if (error) {
        console.error('Error adding event:', error);
        throw error;
      }

      toast.success('Event added successfully');
      form.reset();
      setIsAddDialogOpen(false);
      fetchEvents();
    } catch (error: any) {
      console.error('Error adding event:', error);
      toast.error(error.message || 'Failed to add event');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditEvent = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      const adjustedStartDate = applyPositiveTimeOffset(values.start_date, values.start_time);
      const adjustedEndDate = applyPositiveTimeOffset(values.end_date, values.end_time);

      const { error } = await getEventsTable()
        .update({
          title: values.title,
          description: values.description,
          society_id: values.society_id,
          location: values.location,
          start_date: adjustedStartDate,
          end_date: adjustedEndDate,
          recipients: values.recipients,
        })
        .eq('id', editingEvent?.id);

      if (error) throw error;

      toast.success('Event updated successfully');
      form.reset();
      setIsEditDialogOpen(false);
      setEditingEvent(null);
      fetchEvents();
    } catch (error: any) {
      console.error('Error editing event:', error);
      toast.error(error.message || 'Failed to edit event');
    } finally {
      setIsLoading(false);
    }
  };

  const openEditDialog = (event: Event) => {
    setEditingEvent(event);
    form.reset({
      title: event.title,
      description: event.description,
      society_id: event.society_id,
      location: event.location,
      start_date: event.start_date.split('T')[0],
      start_time: event.start_date.split('T')[1]?.slice(0, 5),
      end_date: event.end_date.split('T')[0],
      end_time: event.end_date.split('T')[1]?.slice(0, 5),
      recipients: event.recipients || [],
    });
    setIsEditDialogOpen(true);
  };

  return (
    <PageLayout title="Events" icon={<Calendar className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            View and manage events across all societies.
          </p>
          
          {isAdminOrManagerOrSCT && (
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Event
            </Button>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Events</h3>
            <div className="text-3xl font-bold text-primary">{events.length}</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Upcoming Events</h3>
            <div className="text-3xl font-bold text-green-500">
              {events.filter(e => isUpcoming(e.start_date)).length}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Past Events</h3>
            <div className="text-3xl font-bold text-amber-500">
              {events.filter(e => !isUpcoming(e.start_date)).length}
            </div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Upcoming Events</h3>
          {events.filter(event => isUpcoming(event.start_date)).length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No upcoming events found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Title</th>
                    <th className="text-left py-2 font-medium">Society</th>
                    <th className="text-left py-2 font-medium">Start Date</th>
                    <th className="text-left py-2 font-medium">End Date</th>
                    <th className="text-left py-2 font-medium">Location</th>
                    {canEditEvents && <th className="text-left py-2 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {events
                    .filter(event => isUpcoming(event.start_date))
                    .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
                    .map(event => (
                      <tr key={event.id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-3">{event.title}</td>
                        <td className="py-3">
                          {!isSCTOrCommitteeOrRegular && ((event as any).society?.name || 'General Event')}
                        </td>
                        <td className="py-3">{applyNegativeTimeOffset(event.start_date)}</td>
                        <td className="py-3">{applyNegativeTimeOffset(event.end_date)}</td>
                        <td className="py-3">{event.location}</td>
                        {canEditEvents && (
                          <td className="py-3">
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
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Past Events</h3>
          {events.filter(event => !isUpcoming(event.start_date)).length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No past events found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Title</th>
                    <th className="text-left py-2 font-medium">Society</th>
                    <th className="text-left py-2 font-medium">Start Date</th>
                    <th className="text-left py-2 font-medium">End Date</th>
                    <th className="text-left py-2 font-medium">Location</th>
                    <th className="text-left py-2 font-medium">Status</th>
                    {canEditEvents  && (
                      <th className="text-left py-2 font-medium">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {events
                    .filter(event => !isUpcoming(event.start_date))
                    .sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime())
                    .map(event => (
                      <tr key={event.id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-3">{event.title}</td>
                        <td className="py-3">
                          {!isSCTOrCommitteeOrRegular && ((event as any).society?.name || 'General Event')}
                        </td>
                        <td className="py-3">{applyNegativeTimeOffset(event.start_date)}</td>
                        <td className="py-3">{applyNegativeTimeOffset(event.end_date)}</td>
                        <td className="py-3">{event.location}</td>
                        <td className="py-3">
                          <span className={`inline-block px-2 py-1 rounded-full text-xs ${
                            event.status === 'completed' 
                              ? 'bg-green-100 text-green-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {event.status}
                          </span>
                        </td>
                        {canEditEvents && (
                          <td className="py-3">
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
        </div>
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Event</DialogTitle>
            <DialogDescription>
              Schedule a new event for your community.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAddEvent)} className="space-y-4 py-4">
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
                        <SelectContent>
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
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="start_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time</FormLabel>
                      <FormControl>
                        <Input {...field} type="time" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
  
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="end_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Time</FormLabel>
                      <FormControl>
                        <Input {...field} type="time" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="recipients"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Send To</FormLabel>
                    <div className="space-y-2">
                      {getRecipientOptions().map((option) => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <Checkbox
                            checked={field.value.includes(option.value)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                field.onChange([...field.value, option.value]);
                              } else {
                                field.onChange(field.value.filter((v) => v !== option.value));
                              }
                            }}
                          />
                          <label className="text-sm font-medium text-muted-foreground">
                            {option.label}
                          </label>
                        </div>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
  
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsAddDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : 'Add Event'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Event</DialogTitle>
            <DialogDescription>
              Update the event details.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleEditEvent)} className="space-y-4 py-4">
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
                        <SelectContent>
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
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="start_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time</FormLabel>
                      <FormControl>
                        <Input {...field} type="time" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
  
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="end_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Time</FormLabel>
                      <FormControl>
                        <Input {...field} type="time" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="recipients"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Send To</FormLabel>
                    <div className="space-y-2">
                      {getRecipientOptions().map((option) => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <Checkbox
                            checked={field.value.includes(option.value)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                field.onChange([...field.value, option.value]);
                              } else {
                                field.onChange(field.value.filter((v) => v !== option.value));
                              }
                            }}
                          />
                          <label className="text-sm font-medium text-muted-foreground">
                            {option.label}
                          </label>
                        </div>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
  
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsEditDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default EventsPage;
