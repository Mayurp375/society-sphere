import React, { useState, useEffect } from 'react';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Home,
  Users,
  ShieldCheck,
  FileText,
  Edit,
  UserPlus,
  Check,
  X,
  Trash2,
  History
} from 'lucide-react';
import { SocietyMember } from '@/lib/database.types';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { supabase } from "@/integrations/supabase/client";
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import FamilyMemberForm from './FamilyMemberForm';
import OwnershipChangeForm from './OwnershipChangeForm';
import RoleChangeForm from './RoleChangeForm';

// Define family member type
export type FamilyMember = {
  id: string;
  name: string;
  age: number;
  sex: string;
  relation: string;
  society_member_id: string;
};

// Define ownership history type
export type OwnershipHistory = {
  id: string;
  society_member_id: string;
  owner_name: string;
  buying_date: string;
  transfer_date: string | null;
  has_documents: boolean;
};

// Define role history type
export type RoleHistory = {
  id: string;
  society_member_id: string;
  role: string;
  date: string;
  remarks: string | null;
};

interface MemberDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: SocietyMember | null;
}

const MemberDetailDialog: React.FC<MemberDetailDialogProps> = ({ 
  isOpen, 
  onClose, 
  member 
}) => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("flat-details");
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [ownershipHistory, setOwnershipHistory] = useState<OwnershipHistory[]>([]);
  const [roleHistory, setRoleHistory] = useState<RoleHistory[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isFamilyFormOpen, setIsFamilyFormOpen] = useState(false);
  const [isOwnershipFormOpen, setIsOwnershipFormOpen] = useState(false);
  const [isRoleFormOpen, setIsRoleFormOpen] = useState(false);
  const [selectedFamilyMember, setSelectedFamilyMember] = useState<FamilyMember | null>(null);
  const [currentRole, setCurrentRole] = useState('Regular Member');

  useEffect(() => {
    if (member?.id) {
      fetchFamilyMembers();
      fetchOwnershipHistory();
      fetchRoleHistory();
    }
  }, [member?.id]);

  const fetchFamilyMembers = async () => {
    if (!member?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('family_members')
        .select('*')
        .eq('society_member_id', member.id);
      
      if (error) {
        console.error('Error fetching family members:', error);
      } else {
        setFamilyMembers(data || []);
      }
    } catch (error) {
      console.error('Exception fetching family members:', error);
    }
  };

  const fetchOwnershipHistory = async () => {
    if (!member?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('ownership_history')
        .select('*')
        .eq('society_member_id', member.id)
        .order('buying_date', { ascending: false });
      
      if (error) {
        console.error('Error fetching ownership history:', error);
      } else {
        setOwnershipHistory(data || []);
      }
    } catch (error) {
      console.error('Exception fetching ownership history:', error);
    }
  };

  const fetchRoleHistory = async () => {
    if (!member?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('role_history')
        .select('*')
        .eq('society_member_id', member.id)
        .order('date', { ascending: false });
      
      if (error) {
        console.error('Error fetching role history:', error);
      } else {
        setRoleHistory(data || []);
        // Set current role from the most recent entry
        if (data && data.length > 0) {
          setCurrentRole(data[0].role);
        }
      }
    } catch (error) {
      console.error('Exception fetching role history:', error);
    }
  };

  const toggleMemberStatus = async () => {
    if (!member?.id) return;

    const newStatus = member.status === 'active' ? 'inactive' : 'active';
    
    try {
      const { error } = await supabase
        .from('society_members')
        .update({ status: newStatus })
        .eq('id', member.id);
      
      if (error) {
        console.error('Error updating member status:', error);
        toast({
          title: "Error",
          description: "Failed to update member status.",
          variant: "destructive"
        });
      } else {
        // Update local state
        if (member) {
          member.status = newStatus;
        }
        toast({
          title: "Success",
          description: `Member is now ${newStatus}.`,
        });
      }
    } catch (error) {
      console.error('Exception updating member status:', error);
    }
  };

  const handleDeleteFamilyMember = async (id: string) => {
    try {
      const { error } = await supabase
        .from('family_members')
        .delete()
        .eq('id', id);
      
      if (error) {
        console.error('Error deleting family member:', error);
        toast({
          title: "Error",
          description: "Failed to delete family member.",
          variant: "destructive"
        });
      } else {
        setFamilyMembers(familyMembers.filter(member => member.id !== id));
        toast({
          title: "Success",
          description: "Family member deleted successfully.",
        });
      }
    } catch (error) {
      console.error('Exception deleting family member:', error);
    }
  };

  const handleEditFamilyMember = (familyMember: FamilyMember) => {
    setSelectedFamilyMember(familyMember);
    setIsFamilyFormOpen(true);
  };

  const handleFamilyFormClose = (refreshData: boolean) => {
    setIsFamilyFormOpen(false);
    setSelectedFamilyMember(null);
    if (refreshData) {
      fetchFamilyMembers();
    }
  };

  const handleOwnershipFormClose = (refreshData: boolean) => {
    setIsOwnershipFormOpen(false);
    if (refreshData) {
      fetchOwnershipHistory();
    }
  };

  const handleRoleFormClose = (refreshData: boolean) => {
    setIsRoleFormOpen(false);
    if (refreshData) {
      fetchRoleHistory();
    }
  };

  if (!member) return null;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[80vw] max-h-[80vh] overflow-hidden flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-2">
            <div className="flex justify-between items-center">
              <DialogTitle className="text-xl flex items-center gap-2">
                Member Details: {member.wing_building_no} {member.flat_number}
                <Badge variant={member.status === 'active' ? 'default' : 'secondary'} className={member.status === 'active' ? 'bg-green-500 hover:bg-green-600' : ''}>
                  {member.status}
                </Badge>
              </DialogTitle>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsEditing(!isEditing)}
                >
                  <Edit className="mr-1 h-4 w-4" />
                  {isEditing ? "Cancel Edit" : "Edit"}
                </Button>
                <Button 
                  variant={member.status === 'active' ? "destructive" : "default"} 
                  size="sm"
                  onClick={toggleMemberStatus}
                >
                  {member.status === 'active' ? <X className="mr-1 h-4 w-4" /> : <Check className="mr-1 h-4 w-4" />}
                  {member.status === 'active' ? "Set Inactive" : "Set Active"}
                </Button>
              </div>
            </div>
            <DialogDescription>
              View and manage details for {member.flat_owner_name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex h-[calc(80vh-140px)] overflow-hidden">
            {/* Left sidebar */}
            <div className="w-56 border-r bg-muted/20">
              <div className="h-full">
                <div className="py-2 px-4 font-medium text-sm">Flat Information</div>
                <button 
                  className={`flex items-center w-full text-left px-4 py-2 transition-colors ${activeTab === 'flat-details' ? 'bg-background text-foreground' : 'text-muted-foreground hover:bg-muted/50'}`}
                  onClick={() => setActiveTab('flat-details')}
                >
                  <Home className="mr-2 h-4 w-4" />
                  Flat Details
                </button>
                <button 
                  className={`flex items-center w-full text-left px-4 py-2 transition-colors ${activeTab === 'family-members' ? 'bg-background text-foreground' : 'text-muted-foreground hover:bg-muted/50'}`}
                  onClick={() => setActiveTab('family-members')}
                >
                  <Users className="mr-2 h-4 w-4" />
                  Family Members
                </button>
                
                <div className="py-2 px-4 font-medium text-sm mt-4">Society Members</div>
                <button 
                  className={`flex items-center w-full text-left px-4 py-2 transition-colors ${activeTab === 'ownership' ? 'bg-background text-foreground' : 'text-muted-foreground hover:bg-muted/50'}`}
                  onClick={() => setActiveTab('ownership')}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Ownership
                </button>
                <button 
                  className={`flex items-center w-full text-left px-4 py-2 transition-colors ${activeTab === 'roles' ? 'bg-background text-foreground' : 'text-muted-foreground hover:bg-muted/50'}`}
                  onClick={() => setActiveTab('roles')}
                >
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Roles Management
                </button>
              </div>
            </div>
            
            {/* Main content area */}
            <div className="flex-1 overflow-auto p-6">
              {/* Render content based on activeTab */}
              {activeTab === "flat-details" && (
                <div className="h-full mt-0">
                  <h3 className="text-lg font-medium mb-4">Flat Details</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Wing/Building</p>
                        <p>{member.wing_building_no || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Flat Number</p>
                        <p>{member.flat_number}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Flat Type</p>
                        <p>{member.flat_type || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Flat Area</p>
                        <p>{member.flat_area_sqft ? `${member.flat_area_sqft} sq.ft` : 'N/A'}</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Owner Name</p>
                        <p>{member.flat_owner_name}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Contact Number</p>
                        <p>{member.phone}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Email</p>
                        <p>{member.email || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Alternative Contact</p>
                        <p>{member.owner_contact || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-8">
                    <h4 className="text-md font-medium mb-2">Additional Information</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Four Wheelers</p>
                        <p>{member.four_wheelers || '0'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Two Wheelers</p>
                        <p>{member.two_wheelers || '0'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Stilt Parking</p>
                        <p>{member.stilt ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Has Maid</p>
                        <p>{member.has_maid ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Has Pet</p>
                        <p>{member.has_pet ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Has Share Certificate</p>
                        <p>{member.has_share_certificate ? 'Yes' : 'No'}</p>
                      </div>
                    </div>
                  </div>
                  
                  {member.member_type === 'tenant' && (
                    <div className="mt-8">
                      <h4 className="text-md font-medium mb-2">Tenant Information</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Tenant Name</p>
                          <p>{member.tenant_name || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Tenant Contact</p>
                          <p>{member.tenant_contact || 'N/A'}</p>
                        </div>
                      </div>
                      
                      <div className="mt-4">
                        <h5 className="text-sm font-medium mb-2">Document Verification</h5>
                        <div className="grid grid-cols-3 gap-2 text-sm">
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-2 ${member.has_rent_agreement ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span>Rent Agreement</span>
                          </div>
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-2 ${member.has_police_verification ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span>Police Verification</span>
                          </div>
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-2 ${member.has_noc ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span>NOC</span>
                          </div>
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-2 ${member.has_id_proof ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span>ID Proof</span>
                          </div>
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-2 ${member.has_electricity_bill ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span>Electricity Bill</span>
                          </div>
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-2 ${member.has_property_tax ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span>Property Tax</span>
                          </div>
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-2 ${member.has_maintenance_receipt ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span>Maintenance Receipt</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {member.remarks && (
                    <div className="mt-8">
                      <h4 className="text-md font-medium mb-2">Remarks</h4>
                      <p className="text-sm">{member.remarks}</p>
                    </div>
                  )}
                </div>
              )}
              
              {activeTab === "family-members" && (
                <div className="h-full mt-0">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium">Family Members</h3>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-normal">
                        {familyMembers.length} members
                      </Badge>
                      <Button 
                        size="sm" 
                        onClick={() => setIsFamilyFormOpen(true)}
                      >
                        <UserPlus className="mr-1 h-4 w-4" />
                        Add Member
                      </Button>
                    </div>
                  </div>
                  
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Age</TableHead>
                        <TableHead>Gender</TableHead>
                        <TableHead>Relation</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {familyMembers.length > 0 ? (
                        familyMembers.map((familyMember) => (
                          <TableRow key={familyMember.id}>
                            <TableCell>{familyMember.name}</TableCell>
                            <TableCell>{familyMember.age}</TableCell>
                            <TableCell>{familyMember.sex}</TableCell>
                            <TableCell>{familyMember.relation}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handleEditFamilyMember(familyMember)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handleDeleteFamilyMember(familyMember.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                            No family members found. Click "Add Member" to add family members.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
              
              {activeTab === "ownership" && (
                <div className="h-full mt-0">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium">Ownership Details</h3>
                    <Button 
                      size="sm" 
                      onClick={() => setIsOwnershipFormOpen(true)}
                    >
                      <History className="mr-1 h-4 w-4" />
                      Change Ownership
                    </Button>
                  </div>
                  
                  <div className="space-y-4 mb-8">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Current Owner</p>
                      <p>{member.flat_owner_name}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Ownership Type</p>
                      <p>{member.member_type === 'owner' ? 'Self Occupied' : 'Rented'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Share Certificate</p>
                      <p>{member.has_share_certificate ? 'Yes' : 'No'}</p>
                    </div>
                  </div>
                  
                  <h4 className="text-md font-medium mb-2">Ownership History</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Owner Name</TableHead>
                        <TableHead>Buying Date</TableHead>
                        <TableHead>Transfer Date</TableHead>
                        <TableHead>Documents</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ownershipHistory.length > 0 ? (
                        ownershipHistory.map((history) => (
                          <TableRow key={history.id}>
                            <TableCell>{history.owner_name}</TableCell>
                            <TableCell>
                              {new Date(history.buying_date).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              {history.transfer_date 
                                ? new Date(history.transfer_date).toLocaleDateString() 
                                : 'Current Owner'}
                            </TableCell>
                            <TableCell>
                              {history.has_documents ? 'Yes' : 'No'}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                            No ownership history found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
              
              {activeTab === "roles" && (
                <div className="h-full mt-0">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium">Roles Management</h3>
                    <Button 
                      size="sm" 
                      onClick={() => setIsRoleFormOpen(true)}
                    >
                      <Edit className="mr-1 h-4 w-4" />
                      Change Role
                    </Button>
                  </div>
                  
                  <div className="p-4 border rounded-md mb-6">
                    <h4 className="text-md font-medium mb-2">Current Role</h4>
                    <Badge variant="outline">{currentRole}</Badge>
                  </div>
                  
                  <h4 className="text-md font-medium mb-2">Role History</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Remarks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {roleHistory.length > 0 ? (
                        roleHistory.map((history) => (
                          <TableRow key={history.id}>
                            <TableCell>
                              {new Date(history.date).toLocaleDateString()}
                            </TableCell>
                            <TableCell>{history.role}</TableCell>
                            <TableCell>{history.remarks || '-'}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-4 text-muted-foreground">
                            No role history found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Family member form */}
      {isFamilyFormOpen && (
        <FamilyMemberForm 
          isOpen={isFamilyFormOpen}
          onClose={handleFamilyFormClose}
          societyMemberId={member.id}
          familyMember={selectedFamilyMember}
        />
      )}
      
      {/* Ownership change form */}
      {isOwnershipFormOpen && (
        <OwnershipChangeForm 
          isOpen={isOwnershipFormOpen}
          onClose={handleOwnershipFormClose}
          societyMemberId={member.id}
          currentOwnerName={member.flat_owner_name || ''}
        />
      )}
      
      {/* Role change form */}
      {isRoleFormOpen && (
        <RoleChangeForm 
          isOpen={isRoleFormOpen}
          onClose={handleRoleFormClose}
          societyMemberId={member.id}
          currentRole={currentRole}
        />
      )}
    </>
  );
};

export default MemberDetailDialog;
