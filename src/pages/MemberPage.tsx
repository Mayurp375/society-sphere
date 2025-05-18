import { useState, useEffect } from 'react';
import { UserPlus, Edit2, Trash2, Search, Plus, Upload, Info } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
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
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import PageLayout from '@/components/layout/PageLayout';
import MemberDetailDialog from '@/components/members/MemberDetailDialog';
import ImportMembersDialog from '@/components/members/ImportMembersDialog';
import FlatInfoDialog from '@/components/members/FlatInfoDialog';

interface Society {
  id: string;
  name: string;
  branch_id: number | null;
}

interface SocietyMember {
  id: string;
  created_at: string;
  society_id: string;
  user_id: string;
  flat_number: string;
  member_type: string;
  phone: string;
  status: string;
  auth_users: {
    name: string;
    email: string;
    phone: string | null;
  } | null;
}

const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  email: z.string().email({ message: "Please enter a valid email" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
  society_id: z.string().min(1, { message: "Please select a society" }),
  member_type: z.string().min(1, { message: "Please select a member type" }),
  flat_number: z.string().min(1, { message: "Flat number is required" }),
});

const MemberPage = () => {
  const { user } = useAuth();
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<SocietyMember | null>(null);
  const [isMemberDetailOpen, setIsMemberDetailOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isAddMemberDialogOpen, setIsAddMemberDialogOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<SocietyMember | null>(null);
  const [isFlatInfoOpen, setIsFlatInfoOpen] = useState(false);
  const [selectedFlatInfo, setSelectedFlatInfo] = useState<SocietyMember | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
      society_id: '',
      member_type: 'regular',
      flat_number: '',
    },
  });

  useEffect(() => {
    const fetchSocieties = async () => {
      try {
        let query = supabase.from('societies').select('id, name, branch_id');

        if (user) {
          if (
            user.role === UserRole.MEMBER ||
            user.role === UserRole.COMMITTEE ||
            user.role === UserRole.SCT ||
            user.role === UserRole.TENANT // <-- Allow TENANT same as MEMBER
          ) {
            if (user.societyId) {
              query = query.eq('id', user.societyId);
            }
          }
          else if (user.role === UserRole.MANAGER) {
            query = query.eq('manager_id', user.id);
          }
          else if (user.role === UserRole.ADMIN && user.branchId) {
            query = query.eq('branch_id', user.branchId);
          }
        }

        const { data, error } = await query;

        if (error) {
          console.error("Error fetching societies:", error);
          toast.error("Failed to load societies");
          return;
        }

        if (data && data.length > 0) {
          setSocieties(data);

          if (user?.societyId) {
            setSelectedSocietyId(user.societyId);
          } else if (data.length > 0) {
            setSelectedSocietyId(data[0].id);
          }
        }
      } catch (error) {
        console.error("Error in fetchSocieties:", error);
        toast.error("An unexpected error occurred");
      }
    };

    fetchSocieties();
  }, [user]);

  useEffect(() => {
    const fetchMembers = async () => {
      if (!selectedSocietyId) return;

      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('society_members')
          .select(`*,auth_users (name, email, phone)
          `)
          .eq('society_id', selectedSocietyId)
          .order('created_at', { ascending: false });

        if (error) {
          console.error("Error fetching members:", error);
          toast.error("Failed to load members");
          return;
        }

        if (data) {
          // Convert financial fields to ensure they're numbers
          const formattedMembers = data.map((member: any) => ({
            ...member,
            maintenance_charge: typeof member.maintenance_charge === 'boolean' ? 0 : Number(member.maintenance_charge),
            parking_charges: typeof member.parking_charges === 'boolean' ? 0 : Number(member.parking_charges),
            outstanding: typeof member.outstanding === 'boolean' ? 0 : Number(member.outstanding),
          }));
          setMembers(formattedMembers as SocietyMember[]);
        }
      } catch (error) {
        console.error("Unexpected error:", error);
        toast.error("An unexpected error occurred");
      } finally {
        setIsLoading(false);
      }
    };

    fetchMembers();
  }, [selectedSocietyId]);

  const filteredMembers = members.filter(member => {
    const query = searchQuery.toLowerCase();
    return (
      (member.auth_users?.name?.toLowerCase().includes(query) || '') ||
      (member.auth_users?.email?.toLowerCase().includes(query) || '') ||
      member.flat_number.toLowerCase().includes(query)
    );
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const handleSocietyChange = (value: string) => {
    setSelectedSocietyId(value);
    form.setValue('society_id', value);
  };

  const handleViewMemberDetails = (member: SocietyMember) => {
    // Ensure all required properties are present with proper types
    const enhancedMember = {
      ...member,
      maintenance_charge: typeof member.maintenance_charge === 'undefined' ? 0 : 
                          typeof member.maintenance_charge === 'boolean' ? 0 : 
                          Number(member.maintenance_charge),
      parking_charges: typeof member.parking_charges === 'undefined' ? 0 : 
                       typeof member.parking_charges === 'boolean' ? 0 : 
                       Number(member.parking_charges),
      outstanding: typeof member.outstanding === 'undefined' ? 0 : 
                   typeof member.outstanding === 'boolean' ? 0 : 
                   Number(member.outstanding),
    };
    setSelectedMember(enhancedMember);
    setIsMemberDetailOpen(true);
  };

  const handleCloseMemberDetail = () => {
    // Refresh members after closing MemberDetailDialog (e.g. after save)
    if (selectedSocietyId) {
      const fetchMembers = async () => {
        try {
          const { data, error } = await supabase
            .from('society_members')
            .select(`*,auth_users (name, email, phone)`)
            .eq('society_id', selectedSocietyId)
            .order('created_at', { ascending: false });

          if (!error && data) {
            setMembers(data as SocietyMember[]);
          }
        } catch (error) {
          // ignore
        }
      };
      fetchMembers();
    }
    setIsMemberDetailOpen(false);
    setSelectedMember(null);
  };

  const handleDeleteMember = (member: SocietyMember) => {
    setMemberToDelete(member);
    setIsDeleteConfirmOpen(true);
  };

  const handleViewFlatInfo = (member: SocietyMember) => {
    // Ensure all required properties are present with proper types
    const enhancedMember = {
      ...member,
      maintenance_charge: typeof member.maintenance_charge === 'undefined' ? 0 : 
                          typeof member.maintenance_charge === 'boolean' ? 0 : 
                          Number(member.maintenance_charge),
      parking_charges: typeof member.parking_charges === 'undefined' ? 0 : 
                       typeof member.parking_charges === 'boolean' ? 0 : 
                       Number(member.parking_charges),
      outstanding: typeof member.outstanding === 'undefined' ? 0 : 
                   typeof member.outstanding === 'boolean' ? 0 : 
                   Number(member.outstanding),
    };
    setSelectedFlatInfo(enhancedMember);
    setIsFlatInfoOpen(true);
  };

  const handleCloseFlatInfo = () => {
    // Refresh members after closing FlatInfoDialog (e.g. after save)
    if (selectedSocietyId) {
      const fetchMembers = async () => {
        try {
          const { data, error } = await supabase
            .from('society_members')
            .select(`*,auth_users (name, email, phone)`)
            .eq('society_id', selectedSocietyId)
            .order('created_at', { ascending: false });

          if (!error && data) {
            setMembers(data as SocietyMember[]);
          }
        } catch (error) {
          // ignore
        }
      };
      fetchMembers();
    }
    setIsFlatInfoOpen(false);
    setSelectedFlatInfo(null);
  };

  const confirmDeleteMember = async () => {
    if (!memberToDelete) return;

    try {
      setIsLoading(true);

      // Delete from auth_users first if user_id exists
      if (memberToDelete.user_id) {
        const { error: authError } = await supabase
          .from('auth_users')
          .delete()
          .eq('id', memberToDelete.user_id);

        if (authError) {
          console.error('Error deleting auth user:', authError.message);
          // Optionally, you can return here if you want to stop on error
        }
      }

      // Then delete from society_members
      const { error: memberError } = await supabase
        .from('society_members')
        .delete()
        .eq('id', memberToDelete.id);

      if (memberError) {
        console.error('Error deleting member:', memberError.message);
      } else {
        console.log('Member and linked user deleted.');
      }

      setMembers(members.filter(m => m.id !== memberToDelete.id));
      toast.success('Member deleted successfully');
    } catch (error: any) {
      console.error('Error deleting member:', error);
      toast.error(error.message || 'Failed to delete member');
    } finally {
      setIsLoading(false);
      setIsDeleteConfirmOpen(false);
      setMemberToDelete(null);
    }
  };

  const handleMemberCreated = () => {
    if (selectedSocietyId) {
      const fetchMembers = async () => {
        try {
          const { data, error } = await supabase
            .from('society_members')
            .select(`
              id, created_at, society_id, user_id, flat_number, member_type, phone, status,
              auth_users (name, email, phone)
            `)
            .eq('society_id', selectedSocietyId)
            .order('created_at', { ascending: false });

          if (error) {
            console.error("Error fetching members:", error);
            return;
          }

          if (data) {
            setMembers(data as SocietyMember[]);
          }
        } catch (error) {
          console.error("Unexpected error:", error);
        }
      };

      fetchMembers();
    }
  };

  const handleMemberUpdated = async () => {
    if (selectedSocietyId) {
      try {
        const { data, error } = await supabase
          .from('society_members')
          .select(`
            id, created_at, society_id, user_id, flat_number, member_type, phone, status,
            auth_users (name, email, phone)
          `)
          .eq('society_id', selectedSocietyId)
          .order('created_at', { ascending: false });

        if (error) {
          console.error("Error fetching members:", error);
          toast.error("Failed to refresh members list");
          return;
        }

        if (data) {
          setMembers(data as SocietyMember[]);
        }
      } catch (error) {
        console.error("Unexpected error:", error);
        toast.error("An unexpected error occurred");
      }
    }
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);

      if (!values.society_id) {
        toast.error('Please select a society for this member');
        return;
      }

      let authUserRole: string;
      switch (values.member_type) {
        case 'sct':
          authUserRole = 'SCT';
          break;
        case 'committee':
          authUserRole = 'COMMITTEE';
          break;
        case 'tenant':
          authUserRole = 'TENANT';
          break;
        default:
          authUserRole = 'MEMBER';
      }

      const { data: existingUser, error: existingUserError } = await supabase
        .from('auth_users')
        .select('id')
        .ilike('email', values.email.trim().toLowerCase())
        .single();

      let authUserId: string;

      if (!existingUserError && existingUser) {
        authUserId = existingUser.id;
        await supabase
          .from('auth_users')
          .update({ role: authUserRole })
          .eq('id', authUserId);
        console.log("Using existing auth user:", authUserId);
      } else {
        const { data: societyData, error: societyError } = await supabase
          .from('societies')
          .select('branch_id')
          .eq('id', values.society_id)
          .single();

        if (societyError) throw societyError;

        const { data: newUser, error: newUserError } = await supabase
          .from('auth_users')
          .insert({
            email: values.email.trim().toLowerCase(),
            name: values.name,
            password: values.password,
            phone: values.phone,
            role: authUserRole,
            branch_id: societyData.branch_id,
            active: true
          })
          .select()
          .single();

        if (newUserError) throw newUserError;
        authUserId = newUser.id;
        console.log("Created new auth user:", authUserId);
      }

      const { data: newMember, error: memberError } = await supabase
        .from('society_members')
        .insert({
          society_id: values.society_id,
          flat_number: values.flat_number,
          phone: values.phone,
          email: values.email.trim().toLowerCase(),
          member_type: values.member_type,
          status: 'active',
          auth_user_id: authUserId
        })
        .select()
        .single();

      if (memberError) throw memberError;

      toast.success('Member added successfully');
      form.reset();
      setIsAddMemberDialogOpen(false);

      if (selectedSocietyId) {
        const { data, error } = await supabase
          .from('society_members')
          .select(`
            id, created_at, society_id, user_id, flat_number, member_type, phone, status,
            auth_users (name, email, phone)
          `)
          .eq('society_id', selectedSocietyId)
          .order('created_at', { ascending: false });

        if (!error && data) {
          setMembers(data as SocietyMember[]);
        }
      }
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(error.message || 'Failed to add member');
    } finally {
      setIsLoading(false);
    }
  };

  const isSocietySelectDisabled = user?.role === UserRole.MEMBER ||
    user?.role === UserRole.COMMITTEE ||
    user?.role === UserRole.SCT ||
    user?.role === UserRole.TENANT; // <-- Disable for TENANT as well

  return (
    <PageLayout title="Society Members" icon={<UserPlus className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={selectedSocietyId}
              onValueChange={handleSocietyChange}
              disabled={isSocietySelectDisabled}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select Society" />
              </SelectTrigger>
              <SelectContent>
                {societies.map((society) => (
                  <SelectItem key={society.id} value={society.id}>
                    {society.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              onClick={() => setIsAddMemberDialogOpen(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Quick Add Member
            </Button>

            <Button
              variant="outline"
              onClick={() => setIsBulkImportOpen(true)}
            >
              <Upload className="h-4 w-4 mr-2" />
              Bulk Import
            </Button>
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
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Flat Number</TableHead>
                  <TableHead>Member Type</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                      No members found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.auth_users?.name || 'N/A'}</TableCell>
                      <TableCell>{member.auth_users?.email || 'N/A'}</TableCell>
                      <TableCell>{member.flat_number}</TableCell>
                      <TableCell className="capitalize">{member.member_type}</TableCell>
                      <TableCell>{member.phone || member.auth_users?.phone || 'N/A'}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${member.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                          }`}>
                          {member.status}
                        </span>
                      </TableCell>
                      <TableCell>{formatDate(member.created_at)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleViewFlatInfo(member)}
                            title="View Flat Info"
                          >
                            <Info className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleViewMemberDetails(member)}
                            title="Edit Member"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => handleDeleteMember(member)}
                            title="Delete Member"
                          >
                            <Trash2 className="h-4 w-4" />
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

      {selectedMember && (
        <MemberDetailDialog
          isOpen={isMemberDetailOpen}
          onClose={handleCloseMemberDetail}
          member={selectedMember}
          onMemberUpdated={handleMemberUpdated}
        />
      )}

      {selectedFlatInfo && (
        <FlatInfoDialog
          isOpen={isFlatInfoOpen}
          onClose={handleCloseFlatInfo}
          member={selectedFlatInfo}
        />
      )}

      <ImportMembersDialog
        isOpen={isBulkImportOpen}
        setIsOpen={setIsBulkImportOpen}
        societyId={selectedSocietyId}
        onSuccess={handleMemberCreated}
      />

      <Dialog open={isAddMemberDialogOpen} onOpenChange={setIsAddMemberDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Member</DialogTitle>
            <DialogDescription>
              Create a new member account with appropriate role privileges.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter member's full name" />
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
                      <Input {...field} placeholder="Enter email address" type="email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter password" type="password" />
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
                name="society_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSocietySelectDisabled}
                      defaultValue={selectedSocietyId}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select society" />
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
                name="member_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Member Type</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select member type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="regular">Regular Member</SelectItem>
                        <SelectItem value="committee">Committee Member</SelectItem>
                        <SelectItem value="sct">SCT Member</SelectItem>
                        <SelectItem value="tenant">Tenant Member</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsAddMemberDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Adding...' : 'Add Member'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this member? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {memberToDelete && (
            <div className="py-4">
              <p><strong>Name:</strong> {memberToDelete.auth_users?.name || 'N/A'}</p>
              <p><strong>Email:</strong> {memberToDelete.auth_users?.email || 'N/A'}</p>
              <p><strong>Flat Number:</strong> {memberToDelete.flat_number}</p>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteConfirmOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteMember}
              disabled={isLoading}
            >
              {isLoading ? 'Deleting...' : 'Delete Member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default MemberPage;
