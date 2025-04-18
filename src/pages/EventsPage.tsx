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
  end_date: z.string().min(1, { message: "End date is required" }),
  recipients: z.array(z.string()).min(1, { message: "Select at least one recipient" }),
});

const EventsPage = () => {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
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
      society_id: user?.role === UserRole.SCT ? user.societyId : null, // Fixed: Using societyId instead of society_id and null instead of societyid
      location: '',
      start_date: '',
      end_date: '',
      recipients: [],
    },
  });

  const fetchEvents = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await getEventsTable()
        .select(`
          *,
          society:society_id(id, name),
          creator:created_by(id, name)
        `);
      
      if (error) throw error;
      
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
      const { data, error } = await getSocietiesTable()
        .select('id, name, branch_id')
        .eq('branch_id', user?.branchId) // Assuming user has branchId
        .eq('status', 'active');
      
      if (error) throw error;
      
      setSocieties(data || []);
    } catch (error: any) {
      console.error('Error fetching societies:', error);
    }
  };

  useEffect(() => {
    fetchEvents();
    if (isAdminOrManagerOrSCT) {
      fetchSocieties();
    }
  }, [isAdminOrManagerOrSCT]);

  const onEditEvent = (event: Event) => {
    setEditingEvent(event);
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

      if (editingEvent) {
        // Update existing event
        const { error } = await getEventsTable()
          .update({
            title: values.title,
            description: values.description,
            society_id: values.society_id,
            location: values.location,
            start_date: values.start_date,
            end_date: values.end_date,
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
            start_date: values.start_date,
            end_date: values.end_date,
            created_by: user?.id || '',
            recipients: values.recipients,
          });

        if (error) throw error;

        toast.success('Event added successfully');
      }

      form.reset();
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

  return (
    <PageLayout title="Events" icon={<Calendar className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            View and manage events across all societies.
          </p>
          
          {isAdminOrManagerOrSCT && (
            <Button onClick={() => setIsDialogOpen(true)}>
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
          {events.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No events found. {isAdminOrManagerOrSCT ? 'Create an event to get started.' : 'Check back later for scheduled events.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {events
                .filter(event => isUpcoming(event.start_date))
                .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
                .map(event => (
                  <div key={event.id} className="border rounded-lg p-4 hover:bg-accent/10 transition-colors">
                    <h4 className="font-medium text-lg">{event.title}</h4>
                    <p className="text-sm text-muted-foreground mb-3">{event.description}</p>
                    
                    <div className="flex flex-wrap gap-y-2">
                      <div className="w-full sm:w-1/2 flex items-center text-xs text-muted-foreground">
                        <Clock className="h-3 w-3 mr-1" />
                        {formatDate(event.start_date)}
                      </div>
                      <div className="w-full sm:w-1/2 flex items-center text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 mr-1" />
                        {event.location}
                      </div>
                    </div>
                    
                    {!isSCTOrCommitteeOrRegular && event.society_id && (
                      <div className="mt-2 flex items-center">
                        <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full">
                          {(event as any).society?.name || 'Unknown Society'}
                        </span>
                      </div>
                    )}
                    
                    {canEditEvents && (
                      <div className="mt-4 flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onEditEvent(event)}
                        >
                          Edit Event
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => onDeleteEvent(event.id)}
                        >
                          Delete Event
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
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
                    <th className="text-left py-2 font-medium">Date</th>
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
                        <td className="py-3">{formatDate(event.start_date)}</td>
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
                        {societies.find((society) => society.id === user.societyId)?.name || 'Unknown Society'} {/* Fixed: Using societyId instead of society_id */}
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
                          {/* <SelectItem value="none">General Event</SelectItem> */}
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
                    <div className="space-y-2">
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
                      <Input {...field} placeholder="Event location" />
                    </FormControl>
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
                      <FormLabel>Start Date & Time</FormLabel>
                      <FormControl>
                        <Input {...field} type="datetime-local" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date & Time</FormLabel>
                      <FormControl>
                        <Input {...field} type="datetime-local" />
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
                  {isLoading ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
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
