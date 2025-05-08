
import { useState, useEffect } from 'react';
import { PhoneCall, User as UserIcon, Phone, Plus, Trash, Edit, Search } from 'lucide-react';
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
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase, createEmergencyContact, updateEmergencyContact, deleteEmergencyContact } from '@/integrations/supabase/client';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Interface for emergency contact to match the database schema
interface EmergencyContact {
  id: number;
  created_at: string;
  name: string | null;
  phone: number | null;
  emergency_contact: boolean | null;
  society_name: string | null;
  contact_type: string | null;
  designation: string | null;
  address: string | null;
}

// Form schema for contact creation
const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
  type: z.string().min(1, { message: "Contact type is required" }),
  designation: z.string().optional(),
  address: z.string().optional(),
  society_id: z.string().optional(),
  is_emergency: z.boolean().default(true),
});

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

const EmergencyPage = () => {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<EmergencyContact[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [societies, setSocieties] = useState<any[]>([]);
  const [selectedContact, setSelectedContact] = useState<EmergencyContact | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN;
  const isManager = user?.role === UserRole.MANAGER;
  const isMemberOrCommittee = [UserRole.MEMBER, UserRole.COMMITTEE, UserRole.SCT, UserRole.TENANT].includes(user?.role as UserRole);
  const canCreateEdit = isAdmin || isManager;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      phone: '',
      type: 'Emergency',
      designation: '',
      address: '',
      society_id: '',
      is_emergency: true,
    },
  });

  const editForm = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      phone: '',
      type: 'Emergency',
      designation: '',
      address: '',
      society_id: '',
      is_emergency: true,
    },
  });

  const fetchContacts = async () => {
    try {
      setIsLoading(true);
      
      const SUPABASE_URL = "https://dilmngwacsleokakpxol.supabase.co";
      
      // Construct query parameters based on user role
      const queryParams = new URLSearchParams({
        role: user?.role || '',
      });
      
      if (user?.societyId) {
        queryParams.append('societyId', user.societyId);
      }
      
      if (user?.branchId) {
        queryParams.append('branchId', user.branchId.toString());
      }
      
      // Get the current session token
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/emergency-contacts?${queryParams.toString()}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token || ''}`,
          },
        }
      );
      
      if (!response.ok) {
        throw new Error(`Error fetching contacts: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('Fetched contacts:', data.contacts);
      
      setContacts(data.contacts || []);
      setFilteredContacts(data.contacts || []);
    } catch (error: any) {
      console.error('Error fetching contacts:', error);
      toast.error('Failed to fetch contacts');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSocieties = async () => {
    try {
      let query = supabase.from('societies').select('id, name');
      
      // If admin has branchId, filter societies by branch
      if (isAdmin && user?.branchId) {
        query = query.eq('branch_id', user.branchId);
      }
      
      // If manager, only show assigned societies
      if (isManager) {
        query = query.eq('manager_id', user?.id);
      }
      
      query = query.eq('status', 'active');
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      console.log('Fetched societies:', data);
      setSocieties(data || []);
    } catch (error: any) {
      console.error('Error fetching societies:', error);
    }
  };

  useEffect(() => {
    fetchContacts();
    if (isAdmin || isManager) {
      fetchSocieties();
    }
  }, [isAdmin, isManager, isMemberOrCommittee, user]);

  useEffect(() => {
    // Filter contacts based on search query
    if (!searchQuery) {
      setFilteredContacts(contacts);
      return;
    }
    
    const lowercaseQuery = searchQuery.toLowerCase();
    const filtered = contacts.filter(contact => 
      (contact.name && contact.name.toLowerCase().includes(lowercaseQuery)) || 
      (contact.designation && contact.designation.toLowerCase().includes(lowercaseQuery)) ||
      (contact.contact_type && contact.contact_type.toLowerCase().includes(lowercaseQuery)) ||
      (contact.phone && contact.phone.toString().includes(lowercaseQuery))
    );
    
    setFilteredContacts(filtered);
  }, [searchQuery, contacts]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      console.log('Submitting contact values:', values);
      
      const contactData = {
        name: values.name,
        phone: Number(values.phone),
        contact_type: values.type,
        designation: values.designation || null,
        address: values.address || null,
        society_name: values.society_id === 'all_societies' ? null : values.society_id || null,
        emergency_contact: values.is_emergency,
      };
      
      console.log('Contact data to insert:', contactData);
      
      const SUPABASE_URL = "https://dilmngwacsleokakpxol.supabase.co";
      
      // Get the current session token
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(`${SUPABASE_URL}/functions/v1/emergency-contacts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify(contactData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to add contact');
      }
      
      toast.success('Contact added successfully');
      form.reset();
      setIsDialogOpen(false);
      fetchContacts();
    } catch (error: any) {
      console.error('Error adding contact:', error);
      toast.error(error.message || 'Failed to add contact');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (contact: EmergencyContact) => {
    setSelectedContact(contact);
    editForm.reset({
      name: contact.name || '',
      phone: contact.phone?.toString() || '',
      type: contact.contact_type || '',
      designation: contact.designation || '',
      address: contact.address || '',
      society_id: contact.society_name || '',
      is_emergency: contact.emergency_contact || false,
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (contact: EmergencyContact) => {
    setSelectedContact(contact);
    setIsDeleteDialogOpen(true);
  };

  const onEditSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!selectedContact) return;
    
    try {
      setIsLoading(true);
      
      console.log('Updating contact with values:', values);
      
      const updateData = {
        name: values.name,
        phone: Number(values.phone),
        contact_type: values.type,
        designation: values.designation || null,
        address: values.address || null,
        society_name: values.society_id === 'all_societies' ? null : values.society_id || null,
        emergency_contact: values.is_emergency,
      };
      
      const SUPABASE_URL = "https://dilmngwacsleokakpxol.supabase.co";
      
      // Get the current session token
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/emergency-contacts/${selectedContact.id}`, 
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token || ''}`,
          },
          body: JSON.stringify(updateData),
        }
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update contact');
      }
      
      toast.success('Contact updated successfully');
      editForm.reset();
      setIsEditDialogOpen(false);
      fetchContacts();
    } catch (error: any) {
      console.error('Error updating contact:', error);
      toast.error(error.message || 'Failed to update contact');
    } finally {
      setIsLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedContact) return;
    
    try {
      setIsLoading(true);
      
      const SUPABASE_URL = "https://dilmngwacsleokakpxol.supabase.co";
      
      // Get the current session token
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/emergency-contacts/${selectedContact.id}`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token || ''}`,
          },
        }
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete contact');
      }
      
      toast.success('Contact deleted successfully');
      setIsDeleteDialogOpen(false);
      fetchContacts();
    } catch (error: any) {
      console.error('Error deleting contact:', error);
      toast.error(error.message || 'Failed to delete contact');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageLayout title="Emergency Contacts" icon={<PhoneCall className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            Important emergency and service contacts for your society.
          </p>
          
          {canCreateEdit && (
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Contact
            </Button>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Emergency Contacts</h3>
            <div className="text-3xl font-bold text-red-500">
              {contacts.filter(c => c.emergency_contact).length}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Service Contacts</h3>
            <div className="text-3xl font-bold text-blue-500">
              {contacts.filter(c => !c.emergency_contact).length}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Contacts</h3>
            <div className="text-3xl font-bold text-primary">{contacts.length}</div>
          </div>
        </div>
        
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            type="text"
            placeholder="Search contacts by name, type, or phone number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        
        {filteredContacts.length === 0 ? (
          <div className="bg-card rounded-lg border p-8 text-center">
            <p className="text-muted-foreground">No contacts found. Add contacts to get started.</p>
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name / Designation</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Society</TableHead>
                  <TableHead>Contact Type</TableHead>
                  {canCreateEdit && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredContacts.map((contact) => (
                  <TableRow key={contact.id}>
                    <TableCell>
                      <div className="font-medium">{contact.name}</div>
                      {contact.designation && (
                        <div className="text-sm text-muted-foreground">{contact.designation}</div>
                      )}
                      {contact.address && (
                        <div className="text-xs text-muted-foreground truncate max-w-[200px]">{contact.address}</div>
                      )}
                    </TableCell>
                    <TableCell>{contact.contact_type}</TableCell>
                    <TableCell>
                      <a 
                        href={`tel:${contact.phone}`} 
                        className="flex items-center text-primary hover:underline"
                      >
                        <Phone className="h-3 w-3 mr-1" />
                        {contact.phone}
                      </a>
                    </TableCell>
                    <TableCell>
                      {contact.society_name ? (
                        <span className="text-sm">{contact.society_name}</span>
                      ) : (
                        <span className="text-sm text-muted-foreground">All Societies</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {contact.emergency_contact ? (
                        <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-md">
                          Emergency
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-md">
                          Service
                        </span>
                      )}
                    </TableCell>
                    {canCreateEdit && (
                      <TableCell>
                        <div className="flex space-x-1">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(contact)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(contact)}>
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Contact</DialogTitle>
            <DialogDescription>
              Add a new contact to your directory.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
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
                control={form.control}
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
                control={form.control}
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
                control={form.control}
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
                control={form.control}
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
                  control={form.control}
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
                control={form.control}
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
                      <FormDescription>
                        Emergency contacts will be highlighted in the directory
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Adding...' : 'Add Contact'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Contact</DialogTitle>
            <DialogDescription>
              Update contact information.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4 py-4">
              <FormField
                control={editForm.control}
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
                control={editForm.control}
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
                control={editForm.control}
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
                control={editForm.control}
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
                control={editForm.control}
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
                  control={editForm.control}
                  name="society_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Society (Optional)</FormLabel>
                      <Select 
                        value={field.value || "all_societies"}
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
                control={editForm.control}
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
                      <FormDescription>
                        Emergency contacts will be highlighted in the directory
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsEditDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Updating...' : 'Update Contact'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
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
                <p><strong>Type:</strong> {selectedContact.contact_type}</p>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={isLoading}>
                {isLoading ? 'Deleting...' : 'Delete Contact'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default EmergencyPage;
