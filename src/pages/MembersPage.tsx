
import { useState, useEffect } from 'react';
import { UserPlus, EditIcon, Trash2Icon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import PageLayout from '@/components/layout/PageLayout';
import MembersCsvTools from '@/components/members/MembersCsvTools';
import MemberDetailDialog from '@/components/members/MemberDetailDialog';
import { SocietyMember } from '@/lib/database.types';

const MembersPage = () => {
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<SocietyMember | null>(null);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [selectedSociety, setSelectedSociety] = useState<any>(null);
  const { user } = useAuth();

  const formSchema = z.object({
    flat_number: z.string().min(1, {
      message: "Flat number is required."
    }),
    phone: z.string().min(1, {
      message: "Phone number is required."
    }),
    email: z.string().email("Invalid email format").optional().or(z.literal('')),
    flat_owner_name: z.string().optional(),
    wing_building_no: z.string().optional(),
    member_type: z.string().default('self_occupied'),
    tenant_name: z.string().optional(),
    owner_contact: z.string().optional(),
    tenant_contact: z.string().optional(),
    status: z.string().default('active')
  });

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      flat_number: "",
      phone: "",
      email: "",
      flat_owner_name: "",
      wing_building_no: "",
      member_type: "self_occupied",
      tenant_name: "",
      owner_contact: "",
      tenant_contact: "",
      status: "active"
    },
  });

  useEffect(() => {
    const fetchSociety = async () => {
      if (user?.societyId) {
        try {
          const { data, error } = await supabase
            .from('societies')
            .select('*')
            .eq('id', user.societyId)
            .single();

          if (error) {
            throw error;
          }

          setSelectedSociety(data);
        } catch (error: any) {
          console.error("Error fetching society:", error);
          toast.error(`Failed to fetch society: ${error.message}`);
        }
      }
    };

    fetchSociety();
  }, [user?.societyId]);

  const fetchMembers = async () => {
    if (selectedSociety) {
      try {
        const { data, error } = await supabase
          .from('society_members')
          .select('*')
          .eq('society_id', selectedSociety.id);

        if (error) {
          throw error;
        }

        setMembers(data || []);
      } catch (error: any) {
        console.error("Error fetching members:", error);
        toast.error(`Failed to fetch members: ${error.message}`);
      }
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [selectedSociety]);

  const handleRowClick = (member: SocietyMember) => {
    setSelectedMember(member);
    setIsDetailDialogOpen(true);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent row click
    if (!window.confirm('Are you sure you want to delete this member?')) return;
    
    try {
      const { error } = await supabase
        .from('society_members')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Member deleted successfully');
      fetchMembers();
    } catch (error: any) {
      console.error("Error deleting member:", error);
      toast.error(`Failed to delete member: ${error.message}`);
    }
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      if (!selectedSociety) {
        toast.error("Please select a society first.");
        return;
      }

      const { error } = await supabase
        .from('society_members')
        .insert({
          ...values,
          society_id: selectedSociety.id,
          user_id: user?.id || crypto.randomUUID(),
        });

      if (error) {
        throw error;
      }

      toast.success("Member added successfully!");
      setIsAddDialogOpen(false);
      form.reset();
      fetchMembers();
    } catch (error: any) {
      console.error("Error adding member:", error);
      toast.error(`Failed to add member: ${error.message}`);
    }
  };

  const getMemberType = (type: string | null | undefined) => {
    switch(type) {
      case 'self_occupied': return 'Self Occupied';
      case 'let_out': return 'Let Out';
      case 'owner': return 'Owner';
      case 'tenant': return 'Tenant';
      default: return 'Owner';
    }
  };

  return (
    <PageLayout title="Members" icon={<UserPlus className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium">Society Members</h3>
          <MembersCsvTools 
            societyId={selectedSociety?.id || ''} 
            members={members}
            onImportComplete={fetchMembers}
            onAddMemberClick={() => setIsAddDialogOpen(true)}
          />
        </div>

        <Table className="border">
          <TableHeader>
            <TableRow>
              <TableHead>Flat Number</TableHead>
              <TableHead>Member Type</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                  No members found. Add members using the buttons above.
                </TableCell>
              </TableRow>
            ) : (
              members.map((member) => (
                <TableRow 
                  key={member.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleRowClick(member)}
                >
                  <TableCell className="font-medium">
                    {member.wing_building_no ? `${member.wing_building_no}-${member.flat_number}` : member.flat_number}
                  </TableCell>
                  <TableCell>{getMemberType(member.member_type)}</TableCell>
                  <TableCell>{member.flat_owner_name}</TableCell>
                  <TableCell>{member.phone}</TableCell>
                  <TableCell>{member.email}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRowClick(member);
                        }}
                        title="Edit member"
                      >
                        <EditIcon className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={(e) => handleDelete(member.id, e)}
                        title="Delete member"
                      >
                        <Trash2Icon className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Member</DialogTitle>
              <DialogDescription>
                Add a new member to the society.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="flat_number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Flat Number</FormLabel>
                        <FormControl>
                          <Input placeholder="A-101" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="wing_building_no"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Wing/Building</FormLabel>
                        <FormControl>
                          <Input placeholder="A" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="member_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Member Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select member type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="self_occupied">Self Occupied</SelectItem>
                          <SelectItem value="let_out">Let Out</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="flat_owner_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Owner Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input placeholder="9876543210" {...field} />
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
                        <FormLabel>Email (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="member@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {form.watch('member_type') === 'let_out' && (
                  <>
                    <FormField
                      control={form.control}
                      name="tenant_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tenant Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Tenant Name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="tenant_contact"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tenant Contact</FormLabel>
                          <FormControl>
                            <Input placeholder="Tenant Contact" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                <DialogFooter>
                  <Button variant="outline" type="button" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={!selectedSociety}>
                    Add Member
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <MemberDetailDialog 
          member={selectedMember}
          isOpen={isDetailDialogOpen}
          onClose={() => setIsDetailDialogOpen(false)}
          onSave={fetchMembers}
        />
      </div>
    </PageLayout>
  );
};

export default MembersPage;
