import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Edit2, X, Save, Clock, UserPlus, Home, Phone, Mail, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  getFamilyMembers, 
  getOwnershipHistory, 
  getRoleHistory,
  addFamilyMember,
  deleteFamilyMember,
  addOwnershipRecord,
  addRoleChange,
  updateMemberRole
} from '@/lib/database-operations';

interface MemberDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: any;
}

const MemberDetailDialog = ({ isOpen, onClose, member }: MemberDetailDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedMember, setEditedMember] = useState<any>({});
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const [ownershipHistory, setOwnershipHistory] = useState<any[]>([]);
  const [roleHistory, setRoleHistory] = useState<any[]>([]);
  const [newFamilyMember, setNewFamilyMember] = useState({
    name: '',
    age: '',
    sex: 'male',
    relation: '',
  });
  const [newOwnership, setNewOwnership] = useState({
    owner_name: '',
    buying_date: '',
    has_documents: false,
  });
  const [newRole, setNewRole] = useState({
    role: 'regular',
    date: new Date().toISOString().split('T')[0],
    remarks: '',
  });

  useEffect(() => {
    if (member && isOpen) {
      setEditedMember({
        name: member.auth_users?.name || '',
        email: member.auth_users?.email || '',
        phone: member.phone || member.auth_users?.phone || '',
        flat_number: member.flat_number || '',
        member_type: member.member_type || 'regular',
        status: member.status || 'active'
      });
      
      fetchMemberDetails();
    }
  }, [member, isOpen]);

  const fetchMemberDetails = async () => {
    setIsLoading(true);
    try {
      const [familyData, ownershipData, roleData] = await Promise.all([
        getFamilyMembers(member.id),
        getOwnershipHistory(member.id),
        getRoleHistory(member.id)
      ]);
      
      setFamilyMembers(familyData);
      setOwnershipHistory(ownershipData);
      setRoleHistory(roleData);
    } catch (error) {
      console.error('Error fetching member details:', error);
      toast.error('Failed to load member details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditedMember({
      ...editedMember,
      [e.target.name]: e.target.value
    });
  };

  const handleSelectChange = (name: string, value: string) => {
    setEditedMember({
      ...editedMember,
      [name]: value
    });
  };

  const saveChanges = async () => {
    setIsLoading(true);
    try {
      // Update society_members table
      const { error: memberError } = await supabase
        .from('society_members')
        .update({
          flat_number: editedMember.flat_number,
          phone: editedMember.phone,
          member_type: editedMember.member_type,
          status: editedMember.status
        })
        .eq('id', member.id);
      
      if (memberError) throw memberError;
      
      // Update auth_users table if auth_user_id exists
      if (member.auth_user_id || member.user_id) {
        const userId = member.auth_user_id || member.user_id;
        
        const { error: userError } = await supabase
          .from('auth_users')
          .update({
            name: editedMember.name,
            email: editedMember.email.toLowerCase(),
            phone: editedMember.phone,
            role: editedMember.member_type === 'committee' ? 'COMMITTEE' :
                  editedMember.member_type === 'sct' ? 'SCT' : 'MEMBER'
          })
          .eq('id', userId);
        
        if (userError) {
          console.error('Error updating auth_user:', userError);
          toast.error('Failed to update user account details');
          return;
        }
      }
      
      toast.success('Member details updated successfully');
      setIsEditing(false);
      
      // If member type changed, add to role history
      if (editedMember.member_type !== member.member_type) {
        await addRoleChange({
          society_member_id: member.id,
          role: editedMember.member_type,
          date: new Date().toISOString(),
          remarks: 'Updated via member details'
        });
        
        await updateMemberRole(member.id, editedMember.member_type);
        
        // Refresh role history
        const roleData = await getRoleHistory(member.id);
        setRoleHistory(roleData);
      }
      
    } catch (error: any) {
      console.error('Error saving changes:', error);
      toast.error(error.message || 'Failed to update member details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddFamilyMember = async () => {
    try {
      setIsLoading(true);
      
      if (!newFamilyMember.name || !newFamilyMember.relation || !newFamilyMember.age) {
        toast.error('Please fill in all required fields');
        return;
      }
      
      const newMember = await addFamilyMember({
        society_member_id: member.id,
        name: newFamilyMember.name,
        age: parseInt(newFamilyMember.age),
        sex: newFamilyMember.sex,
        relation: newFamilyMember.relation
      });
      
      setFamilyMembers([...familyMembers, newMember]);
      setNewFamilyMember({
        name: '',
        age: '',
        sex: 'male',
        relation: '',
      });
      
      toast.success('Family member added successfully');
    } catch (error) {
      console.error('Error adding family member:', error);
      toast.error('Failed to add family member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteFamilyMember = async (id: string) => {
    try {
      setIsLoading(true);
      await deleteFamilyMember(id);
      setFamilyMembers(familyMembers.filter(fm => fm.id !== id));
      toast.success('Family member removed successfully');
    } catch (error) {
      console.error('Error removing family member:', error);
      toast.error('Failed to remove family member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddOwnership = async () => {
    try {
      setIsLoading(true);
      
      if (!newOwnership.owner_name || !newOwnership.buying_date) {
        toast.error('Please fill in all required fields');
        return;
      }
      
      const ownershipRecord = await addOwnershipRecord({
        society_member_id: member.id,
        owner_name: newOwnership.owner_name,
        buying_date: newOwnership.buying_date,
        has_documents: newOwnership.has_documents
      });
      
      setOwnershipHistory([ownershipRecord, ...ownershipHistory]);
      setNewOwnership({
        owner_name: '',
        buying_date: '',
        has_documents: false,
      });
      
      toast.success('Ownership record added successfully');
    } catch (error) {
      console.error('Error adding ownership record:', error);
      toast.error('Failed to add ownership record');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddRole = async () => {
    try {
      setIsLoading(true);
      
      if (!newRole.role || !newRole.date) {
        toast.error('Please fill in all required fields');
        return;
      }
      
      const roleRecord = await addRoleChange({
        society_member_id: member.id,
        role: newRole.role,
        date: new Date(newRole.date).toISOString(),
        remarks: newRole.remarks
      });
      
      await updateMemberRole(member.id, newRole.role);
      
      setRoleHistory([roleRecord, ...roleHistory]);
      setNewRole({
        role: 'regular',
        date: new Date().toISOString().split('T')[0],
        remarks: '',
      });
      
      toast.success('Role change recorded successfully');
    } catch (error) {
      console.error('Error adding role change:', error);
      toast.error('Failed to add role change');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Member Details</DialogTitle>
            
            {!isEditing ? (
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                <Edit2 className="mr-2 h-4 w-4" />
                Edit
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                  <X className="mr-2 h-4 w-4" />
                  Cancel
                </Button>
                <Button size="sm" onClick={saveChanges} disabled={isLoading}>
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>
        
        <Tabs defaultValue="info" className="mt-2">
          <TabsList className="w-full">
            <TabsTrigger value="info" className="flex items-center gap-1">
              <User className="h-4 w-4" />
              Basic Info
            </TabsTrigger>
            <TabsTrigger value="family" className="flex items-center gap-1">
              <UserPlus className="h-4 w-4" />
              Family Members
            </TabsTrigger>
            <TabsTrigger value="ownership" className="flex items-center gap-1">
              <Home className="h-4 w-4" />
              Ownership
            </TabsTrigger>
            <TabsTrigger value="roles" className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              Role History
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="info" className="space-y-6 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Name</label>
                {isEditing ? (
                  <Input 
                    name="name" 
                    value={editedMember.name || ''} 
                    onChange={handleInputChange}
                  />
                ) : (
                  <div className="border rounded-md p-2">
                    {member.auth_users?.name || 'N/A'}
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Email</label>
                {isEditing ? (
                  <Input 
                    name="email" 
                    type="email"
                    value={editedMember.email || ''} 
                    onChange={handleInputChange}
                  />
                ) : (
                  <div className="border rounded-md p-2">
                    {member.auth_users?.email || 'N/A'}
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Phone</label>
                {isEditing ? (
                  <Input 
                    name="phone" 
                    value={editedMember.phone || ''} 
                    onChange={handleInputChange}
                  />
                ) : (
                  <div className="border rounded-md p-2">
                    {member.phone || member.auth_users?.phone || 'N/A'}
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Flat Number</label>
                {isEditing ? (
                  <Input 
                    name="flat_number" 
                    value={editedMember.flat_number || ''} 
                    onChange={handleInputChange}
                  />
                ) : (
                  <div className="border rounded-md p-2">
                    {member.flat_number || 'N/A'}
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Member Type</label>
                {isEditing ? (
                  <Select 
                    value={editedMember.member_type || 'regular'} 
                    onValueChange={(value) => handleSelectChange('member_type', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="regular">Regular Member</SelectItem>
                      <SelectItem value="committee">Committee Member</SelectItem>
                      <SelectItem value="sct">SCT Member</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="border rounded-md p-2 capitalize">
                    {member.member_type || 'N/A'}
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                {isEditing ? (
                  <Select 
                    value={editedMember.status || 'active'} 
                    onValueChange={(value) => handleSelectChange('status', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="border rounded-md p-2 capitalize">
                    {member.status || 'N/A'}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="family" className="space-y-6 pt-4">
            
            <div className="border rounded-md p-4 bg-muted/20">
              <h3 className="font-medium mb-4">Add Family Member</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <Input 
                  placeholder="Name" 
                  value={newFamilyMember.name} 
                  onChange={(e) => setNewFamilyMember({...newFamilyMember, name: e.target.value})}
                />
                <Input 
                  placeholder="Age" 
                  type="number" 
                  value={newFamilyMember.age} 
                  onChange={(e) => setNewFamilyMember({...newFamilyMember, age: e.target.value})}
                />
                <Select 
                  value={newFamilyMember.sex} 
                  onValueChange={(value) => setNewFamilyMember({...newFamilyMember, sex: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sex" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <Input 
                  placeholder="Relation" 
                  value={newFamilyMember.relation} 
                  onChange={(e) => setNewFamilyMember({...newFamilyMember, relation: e.target.value})}
                />
              </div>
              <Button 
                className="mt-4" 
                variant="outline" 
                onClick={handleAddFamilyMember}
                disabled={isLoading}
              >
                Add Family Member
              </Button>
            </div>
            
            <div className="border rounded-md overflow-hidden">
              <table className="min-w-full divide-y divide-border">
                <thead className="bg-muted/50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Name
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Age
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Sex
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Relation
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-border">
                  {familyMembers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-4 text-center text-muted-foreground">
                        No family members added yet
                      </td>
                    </tr>
                  ) : (
                    familyMembers.map((family) => (
                      <tr key={family.id}>
                        <td className="px-6 py-4 whitespace-nowrap">{family.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap">{family.age}</td>
                        <td className="px-6 py-4 whitespace-nowrap capitalize">{family.sex}</td>
                        <td className="px-6 py-4 whitespace-nowrap">{family.relation}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-destructive hover:text-destructive/90"
                            onClick={() => handleDeleteFamilyMember(family.id)}
                            disabled={isLoading}
                          >
                            Remove
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>
          
          <TabsContent value="ownership" className="space-y-6 pt-4">
            
            <div className="border rounded-md p-4 bg-muted/20">
              <h3 className="font-medium mb-4">Add Ownership Record</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input 
                  placeholder="Owner Name" 
                  value={newOwnership.owner_name} 
                  onChange={(e) => setNewOwnership({...newOwnership, owner_name: e.target.value})}
                />
                <Input 
                  placeholder="Buying Date" 
                  type="date" 
                  value={newOwnership.buying_date} 
                  onChange={(e) => setNewOwnership({...newOwnership, buying_date: e.target.value})}
                />
                <div className="flex items-center space-x-2">
                  <input 
                    type="checkbox" 
                    id="has_documents" 
                    checked={newOwnership.has_documents} 
                    onChange={(e) => setNewOwnership({...newOwnership, has_documents: e.target.checked})}
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <label htmlFor="has_documents" className="text-sm">
                    Has Documents
                  </label>
                </div>
              </div>
              <Button 
                className="mt-4" 
                variant="outline" 
                onClick={handleAddOwnership}
                disabled={isLoading}
              >
                Add Ownership Record
              </Button>
            </div>
            
            <div className="border rounded-md overflow-hidden">
              <table className="min-w-full divide-y divide-border">
                <thead className="bg-muted/50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Owner Name
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Buying Date
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Transfer Date
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Has Documents
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-border">
                  {ownershipHistory.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-4 text-center text-muted-foreground">
                        No ownership records found
                      </td>
                    </tr>
                  ) : (
                    ownershipHistory.map((record) => (
                      <tr key={record.id}>
                        <td className="px-6 py-4 whitespace-nowrap">{record.owner_name}</td>
                        <td className="px-6 py-4 whitespace-nowrap">{formatDate(record.buying_date)}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {record.transfer_date ? formatDate(record.transfer_date) : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {record.has_documents ? 'Yes' : 'No'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>
          
          <TabsContent value="roles" className="space-y-6 pt-4">
            
            <div className="border rounded-md p-4 bg-muted/20">
              <h3 className="font-medium mb-4">Add Role Change</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select 
                  value={newRole.role} 
                  onValueChange={(value) => setNewRole({...newRole, role: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="regular">Regular Member</SelectItem>
                    <SelectItem value="committee">Committee Member</SelectItem>
                    <SelectItem value="sct">SCT Member</SelectItem>
                  </SelectContent>
                </Select>
                <Input 
                  placeholder="Date" 
                  type="date" 
                  value={newRole.date} 
                  onChange={(e) => setNewRole({...newRole, date: e.target.value})}
                />
                <Input 
                  placeholder="Remarks (optional)" 
                  value={newRole.remarks} 
                  onChange={(e) => setNewRole({...newRole, remarks: e.target.value})}
                />
              </div>
              <Button 
                className="mt-4" 
                variant="outline" 
                onClick={handleAddRole}
                disabled={isLoading}
              >
                Add Role Change
              </Button>
            </div>
            
            <div className="border rounded-md overflow-hidden">
              <table className="min-w-full divide-y divide-border">
                <thead className="bg-muted/50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Role
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Date
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                      Remarks
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-border">
                  {roleHistory.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-4 text-center text-muted-foreground">
                        No role changes recorded
                      </td>
                    </tr>
                  ) : (
                    roleHistory.map((record) => (
                      <tr key={record.id}>
                        <td className="px-6 py-4 whitespace-nowrap capitalize">{record.role}</td>
                        <td className="px-6 py-4 whitespace-nowrap">{formatDate(record.date)}</td>
                        <td className="px-6 py-4 whitespace-nowrap">{record.remarks || 'N/A'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default MemberDetailDialog;
