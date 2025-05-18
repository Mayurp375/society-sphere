import { useState, useEffect, useRef } from 'react';
import { Calendar, Plus, MapPin, Pencil, Trash2, Check, ChevronDown } from 'lucide-react';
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
  SelectTrigger, 
  SelectValue, 
  SelectContent, 
  SelectItem,
  Select as ShadSelect, 
  SelectContent as ShadSelectContent, 
  SelectItem as ShadSelectItem, 
  SelectTrigger as ShadSelectTrigger, 
  SelectValue as ShadSelectValue 
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar as CalendarIcon, Clock } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as DatePicker } from '@/components/ui/calendar';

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
  const [members, setMembers] = useState<{ id: string; flat_number: string; wing_building_no?: string; flat_owner_name?: string; tenant_name?: string }[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  const isAdmin = user?.role === UserRole.ADMIN;
  const isAdminOrManagerOrSCT = [UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT, UserRole.TENANT].includes(user?.role as UserRole);
  const isSCTOrCommitteeOrRegular = [UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER, UserRole.TENANT].includes(user?.role as UserRole);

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
        // Member/SCT/Committee/TENANT: Only show events from their society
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
      } else if (user?.role === UserRole.TENANT && user.societyId) {
        // For TENANT, just fetch their specific society (same as MEMBER)
        const { data, error } = await getSocietiesTable()
          .select('id, name')
          .eq('id', user.societyId)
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

      // Apply +5:30 offset to start and end dates
      const adjustedStartDate = new Date(values.start_date);
      adjustedStartDate.setHours(adjustedStartDate.getHours() + 5, adjustedStartDate.getMinutes() + 30);

      const adjustedEndDate = new Date(values.end_date);
      adjustedEndDate.setHours(adjustedEndDate.getHours() + 5, adjustedEndDate.getMinutes() + 30);

      const payload: any = {
        title: values.title,
        description: values.description,
        society_id: values.society_id || null,
        location: values.location,
        start_date: adjustedStartDate.toISOString(),
        end_date: adjustedEndDate.toISOString(),
        created_by: user?.id || '',
        recipients: values.recipients,
      };
      if (values.recipients.includes('flat_member')) {
        payload.flat_member_ids = selectedMemberIds;
      }
      if (editingEvent) {
        // Update existing event
        await getEventsTable().update(payload).eq('id', editingEvent.id);

        toast.success('Event updated successfully');
      } else {
        // Create new event
        await getEventsTable().insert(payload);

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

  const formatDateWithOffset = (dateString: string) => {
    const date = new Date(dateString);
    date.setHours(date.getHours() - 5, date.getMinutes() - 30); // Adjust for -5:30 offset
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

  // Helper for resetting form to blank values
  const openCreateEventDialog = () => {
    setEditingEvent(null);
    form.reset({
      title: '',
      description: '',
      society_id: user?.role === UserRole.SCT ? user.societyId : null,
      location: '',
      start_date: '',
      end_date: '',
      recipients: [],
    });
    setIsDialogOpen(true);
  };

  // Fetch members for selected society
  const watchedSocietyId = form.watch('society_id');
  useEffect(() => {
    const fetchMembers = async () => {
      if (!watchedSocietyId) {
        setMembers([]);
        return;
      }
      const { data, error } = await supabase
        .from('society_members')
        .select('id, flat_number, wing_building_no, flat_owner_name, tenant_name')
        .eq('society_id', watchedSocietyId)
        .order('flat_number');
      if (!error && data) setMembers(data);
      else setMembers([]);
    };
    fetchMembers();
  }, [watchedSocietyId]);

  return (
    <PageLayout title="Society Notice & Events" icon={<Calendar className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            View and manage events across all societies.
          </p>
          {isAdminOrManagerOrSCT && (
            <Button onClick={openCreateEventDialog}>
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
                        <td className="py-3">{formatDateWithOffset(event.start_date)}</td>
                        <td className="py-3">{formatDateWithOffset(event.end_date)}</td>
                        <td className="py-3">{event.location}</td>
                        {canEditEvents && (
                          <td className="py-3">
                            <div className="flex space-x-2">
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => onEditEvent(event)}
                                title="Edit"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="icon"
                                onClick={() => onDeleteEvent(event.id)}
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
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
                                size="icon"
                                onClick={() => onEditEvent(event)}
                                title="Edit"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="icon"
                                onClick={() => onDeleteEvent(event.id)}
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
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
        <DialogContent className="sm:max-w-lg">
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
                    <MultiSelect
                      options={[
                        ...getRecipientOptions(),
                        { value: 'flat_member', label: 'Flat Member(s)' }
                      ]}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Select recipients"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Show member select if 'flat_member' is selected and society is chosen */}
              {form.watch('recipients')?.includes('flat_member') && form.watch('society_id') && (
                <FormItem>
                  <FormLabel>Select Flat Member(s)</FormLabel>
                  {/* Replace ShadSelect with custom multi-select with search */}
                  <FlatMemberMultiSelect
                    members={members}
                    selected={selectedMemberIds}
                    setSelected={setSelectedMemberIds}
                  />
                </FormItem>
              )}
              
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
                        <DateTimePicker
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="Select start date & time"
                        />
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
                        <DateTimePicker
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="Select end date & time"
                        />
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

// DateTimePicker component: Date picker, then time picker
function DateTimePicker({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'date' | 'time'>('date');
  const [tempDate, setTempDate] = useState<Date | null>(value ? new Date(value) : null);

  // Show formatted value or placeholder
  const displayValue = value
    ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
    : '';

  // Disable past dates
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start text-left font-normal"
          type="button"
        >
          {displayValue || <span className="text-muted-foreground">{placeholder}</span>}
          <CalendarIcon className="ml-2 h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        {step === 'date' ? (
          <DatePicker
            mode="single"
            selected={tempDate}
            onSelect={(date) => {
              setTempDate(date);
              if (date) setStep('time');
            }}
            initialFocus
            disabled={(date) => date < today}
          />
        ) : (
          <div className="p-4 flex flex-col items-center">
            <div className="mb-2 flex items-center gap-2">
              <Clock className="h-5 w-5" />
              <span className="font-medium">Select Time</span>
            </div>
            <TimeSelector
              date={tempDate}
              onChange={(date) => {
                setTempDate(date);
                if (date) {
                  onChange(date.toISOString());
                  setOpen(false);
                  setStep('date');
                }
              }}
              onBack={() => setStep('date')}
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

// TimeSelector component for picking time with Hr, Min, AM/PM
// In TimeSelector, limit dropdown height to 5 visible options (with scroll)
function TimeSelector({
  date,
  onChange,
  onBack,
}: {
  date: Date | null;
  onChange: (date: Date) => void;
  onBack: () => void;
}) {
  // Default to 12:00 PM if no date
  const initial = date
    ? {
        hour: date.getHours() % 12 === 0 ? 12 : date.getHours() % 12,
        minute: date.getMinutes(),
        ampm: date.getHours() < 12 ? 'AM' : 'PM',
      }
    : { hour: 12, minute: 0, ampm: 'PM' };

  const [hour, setHour] = useState(initial.hour);
  const [minute, setMinute] = useState(initial.minute);
  const [ampm, setAmpm] = useState<'AM' | 'PM'>(initial.ampm as 'AM' | 'PM');

  useEffect(() => {
    if (date) {
      setHour(date.getHours() % 12 === 0 ? 12 : date.getHours() % 12);
      setMinute(date.getMinutes());
      setAmpm(date.getHours() < 12 ? 'AM' : 'PM');
    }
  }, [date]);

  const handleSet = () => {
    if (!date) return;
    let h = hour % 12;
    if (ampm === 'PM') h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    const d = new Date(date);
    d.setHours(h, minute, 0, 0);
    onChange(d);
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-2 items-center">
        <select
          value={hour}
          onChange={e => setHour(Number(e.target.value))}
          className="border rounded px-2 py-1"
          style={{ maxHeight: 5 * 32, overflowY: 'auto' }} // 5 rows, 32px each
          size={5}
        >
          {Array.from({ length: 12 }).map((_, i) => {
            const val = i + 1;
            return (
              <option key={val} value={val}>
                {val.toString().padStart(2, '0')}
              </option>
            );
          })}
        </select>
        <span>:</span>
        <select
          value={minute}
          onChange={e => setMinute(Number(e.target.value))}
          className="border rounded px-2 py-1"
          style={{ maxHeight: 5 * 32, overflowY: 'auto' }}
          size={5}
        >
          {Array.from({ length: 60 }).map((_, i) => (
            <option key={i} value={i}>
              {i.toString().padStart(2, '0')}
            </option>
          ))}
        </select>
        <select
          value={ampm}
          onChange={e => setAmpm(e.target.value as 'AM' | 'PM')}
          className="border rounded px-2 py-1"
        >
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </div>
      <div className="flex gap-2 mt-2">
        <Button size="sm" variant="outline" type="button" onClick={onBack}>
          Back
        </Button>
        <Button size="sm" type="button" onClick={handleSet}>
          Set Time
        </Button>
      </div>
    </div>
  );
}

// MultiSelect component for "Send To"
function MultiSelect({
  options,
  value,
  onChange,
  placeholder,
}: {
  options: { value: string; label: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  // Track focus for dropdown closing
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleToggle = (val: string) => {
    if (val === 'all') {
      if (value.includes('all')) {
        onChange([]);
      } else {
        onChange(['all']);
      }
    } else {
      if (value.includes('all')) {
        onChange([val]);
      } else if (value.includes(val)) {
        onChange(value.filter(v => v !== val));
      } else {
        onChange([...value, val]);
      }
    }
  };

  // If "all" is selected, only show it as selected
  const selectedOptions = value.includes('all')
    ? options.filter(opt => opt.value === 'all')
    : options.filter(opt => value.includes(opt.value));

  return (
    <div className="relative" ref={containerRef}>
      <div
        className="flex flex-wrap items-center gap-1 border rounded px-2 py-1 min-h-[38px] cursor-pointer bg-background"
        onClick={() => setOpen((o) => !o)}
        tabIndex={0}
        role="button"
      >
        {selectedOptions.length === 0 && (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
        {selectedOptions.length > 0 &&
          selectedOptions.map(opt => (
            <span
              key={opt.value}
              className="inline-flex items-center bg-primary/10 text-primary rounded px-2 py-0.5 text-xs mr-1"
            >
              {opt.label}
              <button
                type="button"
                className="ml-1 text-primary hover:text-red-500"
                onClick={e => {
                  e.stopPropagation();
                  handleToggle(opt.value);
                }}
                tabIndex={-1}
              >
                <span className="sr-only">Remove</span>
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        <ChevronDown className="ml-auto h-4 w-4 opacity-50" />
      </div>
      {open && (
        <div className="absolute z-50 mt-1 bg-white border rounded shadow min-w-[200px]">
          {options.map(opt => {
            const checked = value.includes(opt.value);
            const disabled = value.includes('all') && opt.value !== 'all';
            return (
              <label
                key={opt.value}
                className={`flex items-center px-3 py-2 cursor-pointer hover:bg-muted ${
                  checked ? 'bg-primary/10' : ''
                } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                style={{ userSelect: 'none' }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => handleToggle(opt.value)}
                  className="mr-2"
                  tabIndex={-1}
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Replace the Flat Member select with a searchable, multi-select dropdown
// (This code should only appear inside the EventsPage component's render/return block)

// Add this component at the end of the file
function FlatMemberMultiSelect({
  members,
  selected,
  setSelected,
}: {
  members: { id: string; flat_number: string; wing_building_no?: string; flat_owner_name?: string; tenant_name?: string }[];
  selected: string[];
  setSelected: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const filtered = members.filter(m =>
    (m.flat_owner_name || m.tenant_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (m.flat_number || '').toLowerCase().includes(search.toLowerCase()) ||
    (m.wing_building_no || '').toLowerCase().includes(search.toLowerCase())
  );

  const toggle = (id: string) => {
    setSelected(
      selected.includes(id)
        ? selected.filter(sid => sid !== id)
        : [...selected, id]
    );
  };

  return (
    <div className="relative">
      <div
        className="border rounded px-2 py-2 min-h-[38px] bg-background cursor-pointer flex flex-wrap gap-1"
        onClick={() => setOpen(o => !o)}
        tabIndex={0}
        role="button"
      >
        {selected.length === 0 && (
          <span className="text-muted-foreground">Select flat member(s)</span>
        )}
        {selected.length > 0 &&
          selected.map(id => {
            const m = members.find(mem => mem.id === id);
            if (!m) return null;
            return (
              <span
                key={id}
                className="inline-flex items-center bg-primary/10 text-primary rounded px-2 py-0.5 text-xs mr-1"
              >
                {(m.flat_owner_name || m.tenant_name || "Unknown")} - {m.wing_building_no ? `${m.wing_building_no}-` : ''}{m.flat_number}
                <button
                  type="button"
                  className="ml-1 text-primary hover:text-red-500"
                  onClick={e => {
                    e.stopPropagation();
                    toggle(id);
                  }}
                  tabIndex={-1}
                >
                  <span className="sr-only">Remove</span>
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        <ChevronDown className="ml-auto h-4 w-4 opacity-50" />
      </div>
      {open && (
        <div className="absolute z-50 mt-1 bg-white border rounded shadow min-w-[250px] max-h-60 overflow-y-auto">
          <div className="p-2">
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search member..."
              className="mb-2"
            />
            {filtered.length === 0 ? (
              <div className="text-muted-foreground text-sm px-2 py-1">No members found</div>
            ) : (
              filtered.map(m => (
                <label
                  key={m.id}
                  className={`flex items-center px-2 py-1 cursor-pointer hover:bg-muted ${
                    selected.includes(m.id) ? 'bg-primary/10' : ''
                  }`}
                  style={{ userSelect: 'none' }}
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(m.id)}
                    onChange={() => toggle(m.id)}
                    className="mr-2"
                  />
                  {(m.flat_owner_name || m.tenant_name || "Unknown")} - {m.wing_building_no ? `${m.wing_building_no}-` : ''}{m.flat_number}
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default EventsPage;
