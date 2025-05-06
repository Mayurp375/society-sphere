import { useState, useEffect } from 'react';
import { PhoneCall, User as UserIcon, Phone, Plus, Trash, Edit } from 'lucide-react';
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
import { supabase, getEmergencyContactsTable } from '@/integrations/supabase/client';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Contact } from '@/lib/database.types';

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
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [societies, setSocieties] = useState<any[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN;
  const isMemberOrCommittee = [UserRole.MEMBER, UserRole.COMMITTEE].includes(user?.role as UserRole);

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

      let query = getEmergencyContactsTable()
        .select(`
          id,
          name,
          phone,
          contact_type,
          designation,
          address,
          society_id,
          society_name:society(name),
          emergency_contact:is_emergency,
          created_at
        `);

      // If user is a member or committee, only show contacts for their society
      if (isMemberOrCommittee && user?.societyId) {
        query = query.or(`society_id.is.null,society_id.eq.${user.societyId}`);
      }

      const { data, error } = await query;

      if (error) throw error;

      console.log('Fetched contacts:', data);
      setContacts(
        (data || []).map((item) => ({
          id: item.id,
          name: item.name,
          phone: item.phone.toString(),
          type: item.contact_type,
          designation: item.designation,
          address: item.address,
          society: item.society_name,
          is_emergency: item.emergency_contact,
          created_at: item.created_at,
        }))
      );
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
    if (isAdmin) {
      fetchSocieties();
    }
  }, [isAdmin, isMemberOrCommittee, user]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      console.log('Submitting contact values:', values);
      
      // Handle "All Societies" selection appropriately
      const contactData = {
        name: values.name,
        phone: Number(values.phone), // Convert phone to a number
        type: values.type,
        designation: values.designation || '',
        address: values.address || '',
        society_id: values.society_id === 'all_societies' ? null : values.society_id || null,
        is_emergency: values.is_emergency,
        created_by: user?.id,
      };
      
      console.log('Contact data to insert:', contactData);
      
      const { data, error } = await getEmergencyContactsTable()
        .insert(contactData)
        .select();
      
      if (error) {
        console.error('Error details:', error);
        throw error;
      }
      
      console.log('Contact added:', data);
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

  const handleEdit = (contact: Contact) => {
    setSelectedContact(contact);
    editForm.reset({
      name: contact.name,
      phone: contact.phone,
      type: contact.type,
      designation: contact.designation || '',
      address: contact.address || '',
      society_id: contact.society_id || '',
      is_emergency: contact.is_emergency,
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (contact: Contact) => {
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
        phone: values.phone,
        type: values.type,
        designation: values.designation || '',
        address: values.address || '',
        society_id: values.society_id === 'all_societies' ? null : values.society_id || null,
        is_emergency: values.is_emergency,
      };
      
      const { error } = await getEmergencyContactsTable()
        .update({ ...updateData, phone: Number(updateData.phone) })
        .eq('id', Number(selectedContact.id));
      
      if (error) throw error;
      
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
      
      const { error } = await getEmergencyContactsTable()
        .delete()
        .eq('id', Number(selectedContact.id));
      
      if (error) throw error;
      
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

  // Group contacts by type
  const groupedContacts = contacts.reduce((groups, contact) => {
    const group = groups[contact.type] || [];
    group.push(contact);
    groups[contact.type] = group;
    return groups;
  }, {} as Record<string, any[]>);

  return (
    <PageLayout title="Contacts" icon={<PhoneCall className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            Important contacts for your society and community.
          </p>
          
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>
        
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
                          <UserIcon className="h-5 w-5" />
                        </div>
                        <div className="ml-3">
                          <h4 className="font-medium text-base">{contact.name}</h4>
                          {contact.designation && (
                            <p className="text-sm text-muted-foreground">{contact.designation}</p>
                          )}
                        </div>
                      </div>
                      
                      {isAdmin && (
                        <div className="flex space-x-1">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(contact)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(contact)}>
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
                <p><strong>Type:</strong> {selectedContact.type}</p>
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
