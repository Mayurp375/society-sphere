
import React, { useState, useEffect } from 'react';
import {
  Plus,
  Download,
  Upload,
  Edit2,
  Trash2,
  Search,
  User,
  FileDown,
  ArrowDown,
  ArrowUp,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase, getSocietyMembersTable, getSocietiesTable } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

import PageLayout from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SocietyMember as DbSocietyMember } from '@/lib/database.types';

// Define the UI version of SocietyMember with all required fields
interface SocietyMember {
  id: string;
  society_id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  flat_number: string;
  membership_date: string;
  created_at: string;
  // Add these fields to match database fields used in transformation logic
  flat_owner_name?: string;
  wing_building_no?: string;
}

const formSchema = z.object({
  society_id: z.string({ required_error: "Please select a society" }),
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  email: z.string().email({ message: "Please enter a valid email address" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
  address: z.string().min(5, { message: "Address must be at least 5 characters" }),
  membership_date: z.string({ required_error: "Please select a membership date" }),
  flat_number: z.string().min(1, { message: "Flat number is required" }),
});

const bulkUploadSchema = z.object({
  society_id: z.string({ required_error: "Please select a society" }),
  csv_file: z.any(),
});

const MembersPage = () => {
  const { user } = useAuth();
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [societies, setSocieties] = useState<{ id: string; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isBulkUploadDialogOpen, setIsBulkUploadDialogOpen] = useState(false);
  const [currentMember, setCurrentMember] = useState<SocietyMember | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortColumn, setSortColumn] = useState<keyof SocietyMember | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const isAdminOrManager = user?.role === UserRole.ADMIN || user?.role === UserRole.MANAGER;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      society_id: '',
      name: '',
      email: '',
      phone: '',
      address: '',
      membership_date: '',
      flat_number: '',
    }
  });

  const bulkUploadForm = useForm<z.infer<typeof bulkUploadSchema>>({
    resolver: zodResolver(bulkUploadSchema),
    defaultValues: {
      society_id: '',
      csv_file: null,
    }
  });

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        let societiesQuery = getSocietiesTable().select('id, name').eq('status', 'active');
        if (user?.role === UserRole.MANAGER && user?.societyId) {
          societiesQuery = societiesQuery.eq('id', user.societyId);
        }
        const { data: societiesData, error: societiesError } = await societiesQuery;
        if (societiesError) throw societiesError;
        setSocieties(societiesData || []);

        let membersQuery = getSocietyMembersTable().select('*');
        if (user?.role === UserRole.MANAGER && user?.societyId) {
          membersQuery = membersQuery.eq('society_id', user.societyId);
        }
        const { data: membersData, error: membersError } = await membersQuery;
        if (membersError) throw membersError;
        
        // Transform database members to UI members with all required fields
        const transformedMembers: SocietyMember[] = (membersData || []).map((member: DbSocietyMember) => ({
          id: member.id,
          society_id: member.society_id,
          user_id: member.user_id,
          name: member.flat_owner_name || 'Unknown',
          email: member.email || '',
          phone: member.phone,
          address: `${member.wing_building_no || ''} ${member.flat_number}`,
          flat_number: member.flat_number,
          membership_date: member.created_at || '',
          created_at: member.created_at || '',
          // Store original fields for transformation logic
          flat_owner_name: member.flat_owner_name,
          wing_building_no: member.wing_building_no,
        }));
        
        setMembers(transformedMembers);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user?.role, user?.societyId]);

  const filteredMembers = members.filter(member => {
    const query = searchQuery.toLowerCase();
    return (
      member.name.toLowerCase().includes(query) ||
      member.email.toLowerCase().includes(query) ||
      member.phone.toLowerCase().includes(query) ||
      member.address.toLowerCase().includes(query)
    );
  });

  const sortedMembers = React.useMemo(() => {
    if (!sortColumn) return filteredMembers;

    return [...filteredMembers].sort((a, b) => {
      const aValue = a[sortColumn];
      const bValue = b[sortColumn];

      if (aValue === null || aValue === undefined) return sortDirection === 'asc' ? -1 : 1;
      if (bValue === null || bValue === undefined) return sortDirection === 'asc' ? 1 : -1;

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
      }

      return 0;
    });
  }, [filteredMembers, sortColumn, sortDirection]);

  const handleAddMember = async (data: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      const { error } = await getSocietyMembersTable()
        .insert({
          society_id: data.society_id,
          flat_owner_name: data.name,
          email: data.email,
          phone: data.phone,
          flat_number: data.flat_number,
          created_at: data.membership_date,
          user_id: user?.id || '00000000-0000-0000-0000-000000000000',
        });

      if (error) throw error;

      setIsAddDialogOpen(false);
      form.reset();
      toast.success('Member added successfully');

      let membersQuery = getSocietyMembersTable().select('*');
      if (user?.role === UserRole.MANAGER && user?.societyId) {
        membersQuery = membersQuery.eq('society_id', user.societyId);
      }
      const { data: membersData, error: membersError } = await membersQuery;
      if (membersError) throw membersError;
      
      // Transform database members to UI members
      const transformedMembers: SocietyMember[] = (membersData || []).map((member: DbSocietyMember) => ({
        id: member.id,
        society_id: member.society_id,
        user_id: member.user_id,
        name: member.flat_owner_name || 'Unknown',
        email: member.email || '',
        phone: member.phone,
        address: `${member.wing_building_no || ''} ${member.flat_number}`,
        flat_number: member.flat_number,
        membership_date: member.created_at || '',
        created_at: member.created_at || '',
        flat_owner_name: member.flat_owner_name,
        wing_building_no: member.wing_building_no,
      }));
      
      setMembers(transformedMembers);
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(error.message || 'Failed to add member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditMember = async (data: z.infer<typeof formSchema>) => {
    if (!currentMember) return;

    try {
      setIsLoading(true);
      const { error } = await getSocietyMembersTable()
        .update({
          society_id: data.society_id,
          flat_owner_name: data.name,
          email: data.email,
          phone: data.phone,
          flat_number: data.flat_number,
          created_at: data.membership_date,
        })
        .eq('id', currentMember.id);

      if (error) throw error;

      setIsEditDialogOpen(false);
      setCurrentMember(null);
      toast.success('Member updated successfully');

      let membersQuery = getSocietyMembersTable().select('*');
      if (user?.role === UserRole.MANAGER && user?.societyId) {
        membersQuery = membersQuery.eq('society_id', user.societyId);
      }
      const { data: membersData, error: membersError } = await membersQuery;
      if (membersError) throw membersError;
      
      // Transform database members to UI members
      const transformedMembers: SocietyMember[] = (membersData || []).map((member: DbSocietyMember) => ({
        id: member.id,
        society_id: member.society_id,
        user_id: member.user_id,
        name: member.flat_owner_name || 'Unknown',
        email: member.email || '',
        phone: member.phone,
        address: `${member.wing_building_no || ''} ${member.flat_number}`,
        flat_number: member.flat_number,
        membership_date: member.created_at || '',
        created_at: member.created_at || '',
        flat_owner_name: member.flat_owner_name,
        wing_building_no: member.wing_building_no,
      }));
      
      setMembers(transformedMembers);
    } catch (error: any) {
      console.error('Error updating member:', error);
      toast.error(error.message || 'Failed to update member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteMember = async () => {
    if (!currentMember) return;

    try {
      setIsLoading(true);
      const { error } = await getSocietyMembersTable()
        .delete()
        .eq('id', currentMember.id);

      if (error) throw error;

      setIsDeleteDialogOpen(false);
      setCurrentMember(null);
      toast.success('Member deleted successfully');

      let membersQuery = getSocietyMembersTable().select('*');
      if (user?.role === UserRole.MANAGER && user?.societyId) {
        membersQuery = membersQuery.eq('society_id', user.societyId);
      }
      const { data: membersData, error: membersError } = await membersQuery;
      if (membersError) throw membersError;
      
      // Transform database members to UI members
      const transformedMembers: SocietyMember[] = (membersData || []).map((member: DbSocietyMember) => ({
        id: member.id,
        society_id: member.society_id,
        user_id: member.user_id,
        name: member.flat_owner_name || 'Unknown',
        email: member.email || '',
        phone: member.phone,
        address: `${member.wing_building_no || ''} ${member.flat_number}`,
        flat_number: member.flat_number,
        membership_date: member.created_at || '',
        created_at: member.created_at || '',
        flat_owner_name: member.flat_owner_name,
        wing_building_no: member.wing_building_no,
      }));
      
      setMembers(transformedMembers);
    } catch (error: any) {
      console.error('Error deleting member:', error);
      toast.error(error.message || 'Failed to delete member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkUpload = async (data: z.infer<typeof bulkUploadSchema>) => {
    try {
      setIsLoading(true);
      if (!data.csv_file) {
        toast.error('Please select a CSV file');
        return;
      }

      const file = data.csv_file[0];
      const reader = new FileReader();

      reader.onload = async (e: any) => {
        const binaryStr = e.target.result;
        const workbook = XLSX.read(binaryStr, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const csvData: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const headers = csvData[0];
        const rows = csvData.slice(1);

        const membersToInsert = rows.map((row: any) => {
          const csv: any = {};
          headers.forEach((header: any, index: number) => {
            csv[header] = row[index];
          });

          const memberData: any = {
            society_id: data.society_id,
            flat_owner_name: csv.name || '',
            email: csv.email || '',
            phone: csv.phone || '',
            flat_number: csv.flat_number || '',
            created_at: csv.membership_date || new Date().toISOString(),
            user_id: user?.id || '00000000-0000-0000-0000-000000000000',
          };

          return memberData;
        });

        const { error } = await getSocietyMembersTable().insert(membersToInsert);

        if (error) throw error;

        toast.success('Members uploaded successfully');
        setIsBulkUploadDialogOpen(false);
        bulkUploadForm.reset();

        let membersQuery = getSocietyMembersTable().select('*');
        if (user?.role === UserRole.MANAGER && user?.societyId) {
          membersQuery = membersQuery.eq('society_id', user.societyId);
        }
        const { data: membersData, error: membersError } = await membersQuery;
        if (membersError) throw membersError;
        
        // Transform database members to UI members
        const transformedMembers: SocietyMember[] = (membersData || []).map((member: DbSocietyMember) => ({
          id: member.id,
          society_id: member.society_id,
          user_id: member.user_id,
          name: member.flat_owner_name || 'Unknown',
          email: member.email || '',
          phone: member.phone,
          address: `${member.wing_building_no || ''} ${member.flat_number}`,
          flat_number: member.flat_number,
          membership_date: member.created_at || '',
          created_at: member.created_at || '',
          flat_owner_name: member.flat_owner_name,
          wing_building_no: member.wing_building_no,
        }));
        
        setMembers(transformedMembers);
      };

      reader.onerror = () => {
        toast.error('Error reading CSV file');
        setIsLoading(false);
      };

      reader.onabort = () => {
        toast.error('File reading aborted');
        setIsLoading(false);
      };

      reader.readAsBinaryString(file);
    } catch (error: any) {
      console.error('Error uploading members:', error);
      toast.error(error.message || 'Failed to upload members');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const headers = ["name", "email", "phone", "flat_number", "membership_date"];
    const worksheet = XLSX.utils.aoa_to_sheet([headers]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "MembersTemplate");
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    saveAs(blob, "members_template.csv");
  };

  const openEditDialog = (member: SocietyMember) => {
    setCurrentMember(member);
    form.reset({
      society_id: member.society_id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      address: member.address,
      membership_date: member.membership_date,
      flat_number: member.flat_number,
    });
    setIsEditDialogOpen(true);
  };

  const confirmDeleteMember = (member: SocietyMember) => {
    setCurrentMember(member);
    setIsDeleteDialogOpen(true);
  };

  const getSocietyName = (societyId: string) => {
    const society = societies.find(s => s.id === societyId);
    return society ? society.name : 'Unknown';
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const setSorting = (column: keyof SocietyMember) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const renderSortArrow = (column: keyof SocietyMember) => {
    if (sortColumn === column) {
      return sortDirection === 'asc' ? <ArrowUp className="h-4 w-4 inline-block ml-1" /> : <ArrowDown className="h-4 w-4 inline-block ml-1" />;
    }
    return null;
  };

  return (
    <PageLayout title="Members Management" icon={<User className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex gap-2">
            {isAdminOrManager && (
              <Button onClick={() => setIsBulkUploadDialogOpen(true)}>
                <Upload className="h-4 w-4 mr-2" />
                Bulk Upload
              </Button>
            )}
            {isAdminOrManager && (
              <Button onClick={handleDownloadTemplate}>
                <FileDown className="h-4 w-4 mr-2" />
                Download Template
              </Button>
            )}
            {isAdminOrManager && (
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
          </div>
        ) : (
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead onClick={() => setSorting('name')} className="cursor-pointer">
                    Name{renderSortArrow('name')}
                  </TableHead>
                  <TableHead onClick={() => setSorting('email')} className="cursor-pointer">
                    Email{renderSortArrow('email')}
                  </TableHead>
                  <TableHead onClick={() => setSorting('phone')} className="cursor-pointer">
                    Phone{renderSortArrow('phone')}
                  </TableHead>
                  <TableHead onClick={() => setSorting('address')} className="cursor-pointer">
                    Address{renderSortArrow('address')}
                  </TableHead>
                  <TableHead onClick={() => setSorting('membership_date')} className="cursor-pointer">
                    Membership Date{renderSortArrow('membership_date')}
                  </TableHead>
                  <TableHead>Society</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                      No members found
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.name}</TableCell>
                      <TableCell>{member.email}</TableCell>
                      <TableCell>{member.phone}</TableCell>
                      <TableCell>{member.address}</TableCell>
                      <TableCell>{formatDate(member.membership_date)}</TableCell>
                      <TableCell>{getSocietyName(member.society_id)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(member)}
                            title="Edit member"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => confirmDeleteMember(member)}
                            title="Delete member"
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Member</DialogTitle>
            <DialogDescription>
              Create a new member account for a society.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAddMember)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="society_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a society" />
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
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="John Doe" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="user@example.com" />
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
                      <Input {...field} placeholder="123-456-7890" />
                    </FormControl>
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
                      <Input {...field} placeholder="A-101" />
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
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="123 Main St" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="membership_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Membership Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Creating...' : 'Create Member'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Member</DialogTitle>
            <DialogDescription>
              Update member account information.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleEditMember)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="society_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a society" />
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
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="John Doe" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="user@example.com" />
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
                      <Input {...field} placeholder="123-456-7890" />
                    </FormControl>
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
                      <Input {...field} placeholder="A-101" />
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
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="123 Main St" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="membership_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Membership Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Updating...' : 'Update Member'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isBulkUploadDialogOpen} onOpenChange={setIsBulkUploadDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Bulk Upload Members</DialogTitle>
            <DialogDescription>
              Upload a CSV file to add multiple members at once.
            </DialogDescription>
          </DialogHeader>

          <Form {...bulkUploadForm}>
            <form onSubmit={bulkUploadForm.handleSubmit(handleBulkUpload)} className="space-y-4 py-4">
              <FormField
                control={bulkUploadForm.control}
                name="society_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a society" />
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
                control={bulkUploadForm.control}
                name="csv_file"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CSV File</FormLabel>
                    <FormControl>
                      <Input
                        type="file"
                        accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                        onChange={(e) => field.onChange(e.target.files)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsBulkUploadDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Uploading...' : 'Upload Members'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the member account for {currentMember?.name}. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteMember} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageLayout>
  );
};

export default MembersPage;
