import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDate } from '@/lib/utils';
import { SocietyMember } from '@/lib/database.types';
import { Plus, Trash, ArrowRight } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import FamilyMemberFormDialog from './FamilyMemberFormDialog';
import OwnershipChangeForm from './OwnershipChangeForm';
import { Switch } from '@/components/ui/switch';

const memberFormSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  email: z.string().email({ message: "Please enter a valid email" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
  member_type: z.string().min(1, { message: "Please select a member type" }),
  remarks: z.string().optional(),
});

interface MemberDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: SocietyMember | null;
  onMemberUpdated?: () => void;
}

const MemberDetailDialog = ({ isOpen, onClose, member, onMemberUpdated }: MemberDetailDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const [ownershipHistory, setOwnershipHistory] = useState<any[]>([]);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [showFamilyMemberForm, setShowFamilyMemberForm] = useState(false);
  const [showOwnershipForm, setShowOwnershipForm] = useState(false);
  const [activeStatus, setActiveStatus] = useState<boolean | null>(null);
  const [toggleLoading, setToggleLoading] = useState(false);

  const form = useForm<z.infer<typeof memberFormSchema>>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      member_type: '',
      remarks: '',
    },
  });

  useEffect(() => {
    if (!member) return;

    // Always set form values directly from member, not from state
    form.setValue('name', member.flat_owner_name || '');
    form.setValue('email', member.email || '');
    form.setValue('phone', member.phone || '');
    form.setValue('member_type', member.member_type || 'regular');
    form.setValue('remarks', member.remarks || '');

    fetchFamilyMembers(member.id);
    fetchOwnershipHistory(member.id);

    // Fetch latest name/email from auth_users and update form if available
    if (member.auth_user_id) {
      supabase
        .from('auth_users')
        .select('name, email')
        .eq('id', member.auth_user_id)
        .single()
        .then(({ data, error }) => {
          if (!error && data) {
            form.setValue('name', data.name || member.flat_owner_name || '');
            form.setValue('email', data.email || member.email || '');
          }
        });
    }
  // Only run when member changes
  }, [member]);

  useEffect(() => {
    if (member) {
      setActiveStatus(member.status === 'active');
    }
  }, [member]);

  const fetchFamilyMembers = async (memberId: string) => {
    try {
      const { data, error } = await supabase
        .from('family_members')
        .select('*')
        .eq('society_member_id', memberId)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setFamilyMembers(data || []);
    } catch (error) {
      console.error('Error fetching family members:', error);
    }
  };

  const fetchOwnershipHistory = async (memberId: string) => {
    try {
      const { data, error } = await supabase
        .from('ownership_history')
        .select('*')
        .eq('society_member_id', memberId)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setOwnershipHistory(data || []);
    } catch (error) {
      console.error('Error fetching ownership history:', error);
    }
  };

  const onSubmit = async (values: z.infer<typeof memberFormSchema>) => {
    if (!member) return;
    
    setIsLoading(true);
    
    try {
      // First update the auth_user if it exists
      if (member.auth_user_id) {
        // Map member_type to correct auth_users role
        let authRole = 'MEMBER';
        if (values.member_type === 'committee') authRole = 'COMMITTEE';
        else if (values.member_type === 'sct') authRole = 'SCT';
        else if (values.member_type === 'tenant') authRole = 'TENANT';
        else if (values.member_type === 'regular') authRole = 'MEMBER';

        const { error: authError } = await supabase
          .from('auth_users')
          .update({
            name: values.name,
            email: values.email,
            phone: values.phone,
            role: authRole
          })
          .eq('id', member.auth_user_id);
          
        if (authError) throw authError;
      }
      
      // Now update the society_member
      const { error: memberError } = await supabase
        .from('society_members')
        .update({
          phone: values.phone,
          member_type: values.member_type,
          remarks: values.remarks,
          email: values.email,
          flat_owner_name: values.name
        })
        .eq('id', member.id);
        
      if (memberError) throw memberError;
      
      toast.success('Member updated successfully');
      
      // Call the update callback to refresh the member list
      if (onMemberUpdated) {
        onMemberUpdated();
      }
      
      onClose();
      
    } catch (error: any) {
      console.error('Error updating member:', error);
      toast.error(error.message || 'Failed to update member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleChange = (newRole: string) => {
    // Only update the form value, do not call API here
    form.setValue('member_type', newRole);
  };

  const handleDeleteFamilyMember = async (familyMemberId: string) => {
    try {
      const { error } = await supabase
        .from('family_members')
        .delete()
        .eq('id', familyMemberId);

      if (error) throw error;

      toast.success('Family member removed successfully');
      fetchFamilyMembers(member!.id);
    } catch (error: any) {
      console.error('Error deleting family member:', error);
      toast.error(error.message || 'Failed to remove family member');
    }
  };

  const handleToggleActive = async () => {
    if (!member) return;
    setToggleLoading(true);
    try {
      const { data: updatedMembers, error: memberError } = await supabase
          .from('society_members')
          .update({ status: !activeStatus ? 'active' : 'inactive' })
          .eq('id', member.id)
          .select('auth_user_id'); // fetch auth_user_id after update

      if (memberError) {
        console.error('Failed to update society_members:', memberError);
      } else if (updatedMembers && updatedMembers.length > 0) {
        const authUserId = updatedMembers[0].auth_user_id;

        // Step 2: Update corresponding auth_users status
        const { error: authError } = await supabase
            .from('auth_users')
            .update({ active: !activeStatus })
            .eq('id', authUserId);

        if (authError) {
          console.error('Failed to update auth_users:', authError);
        }
      }
      //auth_user -> active
      // if (error) throw error;
      setActiveStatus((prev) => !prev);
      if (onMemberUpdated) onMemberUpdated();
      toast.success(`Member ${!activeStatus ? 'activated' : 'deactivated'}`);
    } catch (error) {
      toast.error('Failed to update member status');
      console.error(error);
    } finally {
      setToggleLoading(false);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle>Member Details</DialogTitle>
              <div className="flex items-center gap-2">
                <Switch
                  checked={!!activeStatus}
                  onCheckedChange={handleToggleActive}
                  disabled={toggleLoading}
                />
                <span className="text-xs text-muted-foreground">
                  {toggleLoading ? 'Updating...' : activeStatus ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            <DialogDescription>
              View and edit member information
            </DialogDescription>
          </DialogHeader>
          
          <Tabs 
            value={activeTab} 
            onValueChange={setActiveTab} 
            className="w-full pt-2"
          >
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="ownership">Ownership History</TabsTrigger>
              <TabsTrigger value="family">Family Members</TabsTrigger>
            </TabsList>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <TabsContent value="basic" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input {...field} />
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
                            <Input {...field} type="email" />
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
                            <Input {...field} />
                          </FormControl>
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
                          <div className="flex items-center gap-2">
                            <Select 
                              value={field.value} 
                              onValueChange={handleRoleChange}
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
                                <SelectItem value="tenant">Tenant</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="remarks"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel>Remarks</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>
                
                <TabsContent value="ownership" className="space-y-4">
                  <div className="flex justify-end">
                    <Button 
                      type="button"
                      onClick={() => setShowOwnershipForm(true)}
                      className="mb-4"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Transfer Ownership
                    </Button>
                  </div>
                  <div className="border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Owner Name</TableHead>
                          <TableHead>From</TableHead>
                          <TableHead>To</TableHead>
                          <TableHead>Documents</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {ownershipHistory.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                              No ownership history available
                            </TableCell>
                          </TableRow>
                        ) : (
                          ownershipHistory.map((history) => (
                            <TableRow key={history.id}>
                              <TableCell>{history.owner_name}</TableCell>
                              <TableCell>{formatDate(history.buying_date)}</TableCell>
                              <TableCell>{formatDate(history.transfer_date)}</TableCell>
                              <TableCell>{history.has_documents ? 'Yes' : 'No'}</TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </TabsContent>
                
                <TabsContent value="family" className="space-y-4">
                  <div className="flex justify-end">
                    <Button 
                      type="button"
                      onClick={() => setShowFamilyMemberForm(true)}
                      className="mb-4"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Family Member
                    </Button>
                  </div>
                  <div className="border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Relation</TableHead>
                          <TableHead>Age</TableHead>
                          <TableHead>Gender</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {familyMembers.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center">
                              No family members added
                            </TableCell>
                          </TableRow>
                        ) : (
                          familyMembers.map((family) => (
                            <TableRow key={family.id}>
                              <TableCell>{family.name}</TableCell>
                              <TableCell>{family.relation}</TableCell>
                              <TableCell>{family.age}</TableCell>
                              <TableCell>{family.sex}</TableCell>
                              <TableCell>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDeleteFamilyMember(family.id)}
                                >
                                  <Trash className="w-4 h-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </TabsContent>
                
                <DialogFooter className="pt-4">
                  <Button variant="outline" type="button" onClick={onClose} disabled={isLoading}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Saving...' : 'Save Changes'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </Tabs>
        </DialogContent>
      </Dialog>

      {showFamilyMemberForm && member && (
        <FamilyMemberFormDialog
          isOpen={showFamilyMemberForm}
          onClose={() => setShowFamilyMemberForm(false)}
          onSuccess={() => fetchFamilyMembers(member.id)}
          societyMemberId={member.id}
        />
      )}

      {showOwnershipForm && member && (
        <OwnershipChangeForm
          isOpen={showOwnershipForm}
          onClose={() => setShowOwnershipForm(false)}
          societyMemberId={member.id}
          currentOwnerName={member.flat_owner_name || ''}
        />
      )}
    </>
  );
};

export default MemberDetailDialog;
