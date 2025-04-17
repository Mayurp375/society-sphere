
import { useState, useEffect } from 'react';
import { SocietyMember } from '@/lib/database.types';
import { getRoleHistory, getOwnershipHistory, getFamilyMembers } from '@/lib/database-operations';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import FamilyMemberForm from './FamilyMemberForm';
import OwnershipChangeForm from './OwnershipChangeForm';
import RoleChangeForm from './RoleChangeForm';
import { 
  Edit, 
  UserPlus, 
  History, 
  ArrowDownUp, 
  ClipboardCheck, 
  X,
  Home,
  Users,
  Clock,
  ShieldCheck,
  Trash2
} from 'lucide-react';

interface MemberDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: SocietyMember | null;
}

export function MemberDetailDialog({ isOpen, onClose, member }: MemberDetailDialogProps) {
  const [activeSection, setActiveSection] = useState('details');
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const [ownershipHistory, setOwnershipHistory] = useState<any[]>([]);
  const [roleHistory, setRoleHistory] = useState<any[]>([]);
  const [isFamilyMemberFormOpen, setIsFamilyMemberFormOpen] = useState(false);
  const [isOwnershipFormOpen, setIsOwnershipFormOpen] = useState(false);
  const [isRoleChangeFormOpen, setIsRoleChangeFormOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedMember, setEditedMember] = useState<SocietyMember | null>(null);
  const [editingFamilyMemberId, setEditingFamilyMemberId] = useState<string | null>(null);

  useEffect(() => {
    const fetchMemberDetails = async () => {
      if (isOpen && member) {
        try {
          // Fetch the latest member details
          const { data: updatedMember, error } = await supabase
            .from('society_members')
            .select('*')
            .eq('id', member.id)
            .single();

          if (error) throw error;

          setEditedMember(updatedMember);

          // Fetch role history
          getRoleHistory(member.id).then(setRoleHistory).catch(error => {
            console.error('Failed to fetch role history:', error);
          });

          // Fetch family members
          getFamilyMembers(member.id).then(setFamilyMembers).catch(error => {
            console.error('Failed to fetch family members:', error);
          });

          // Fetch ownership history
          getOwnershipHistory(member.id).then(setOwnershipHistory).catch(error => {
            console.error('Failed to fetch ownership history:', error);
          });

          setIsEditMode(false);
        } catch (error) {
          console.error('Error fetching member details:', error);
          toast.error('Failed to fetch member details');
        }
      }
    };

    fetchMemberDetails();
  }, [isOpen, member]);

  const handleRoleChangeFormClose = (refreshData: boolean = false) => {
    setIsRoleChangeFormOpen(false);
    if (refreshData && member) {
      getRoleHistory(member.id).then(setRoleHistory);
    }
  };

  const handleFamilyMemberFormClose = (refreshData: boolean = false) => {
    setIsFamilyMemberFormOpen(false);
    setEditingFamilyMemberId(null);
    if (refreshData && member) {
      getFamilyMembers(member.id).then(setFamilyMembers);
    }
  };
  
  const handleOwnershipFormClose = (refreshData: boolean = false) => {
    setIsOwnershipFormOpen(false);
    if (refreshData && member) {
      getOwnershipHistory(member.id).then(setOwnershipHistory);
    }
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const handleChangeStatus = async () => {
    if (!member) return;
    
    try {
      const newStatus = member.status === 'active' ? 'inactive' : 'active';
      
      const { error } = await supabase
        .from('society_members')
        .update({ status: newStatus })
        .eq('id', member.id);
        
      if (error) throw error;
      
      // Update the local member state with the new status
      if (editedMember) {
        setEditedMember({...editedMember, status: newStatus});
      }
      
      toast.success(`Member status changed to ${newStatus}`);
    } catch (error) {
      console.error('Error changing member status:', error);
      toast.error('Failed to update member status');
    }
  };

  const handleEdit = async () => {
    setIsEditMode(!isEditMode);
  
    // If we're exiting edit mode, save the changes
    if (isEditMode && editedMember && member) {
      try {
        // Update the society_members table
        const { error } = await supabase
          .from('society_members')
          .update({
            member_type: editedMember.member_type,
            wing_building_no: editedMember.wing_building_no,
            flat_number: editedMember.flat_number,
            flat_owner_name: editedMember.flat_owner_name,
            owner_contact: editedMember.owner_contact,
            phone: editedMember.phone,
            email: editedMember.email,
            tenant_name: editedMember.tenant_name,
            tenant_contact: editedMember.tenant_contact,
            flat_type: editedMember.flat_type,
            flat_area_sqft: editedMember.flat_area_sqft,
            four_wheelers: editedMember.four_wheelers,
            two_wheelers: editedMember.two_wheelers,
            has_maid: editedMember.has_maid,
            has_pet: editedMember.has_pet,
            has_share_certificate: editedMember.has_share_certificate,
            stilt: editedMember.stilt,
            has_rent_agreement: editedMember.has_rent_agreement,
            has_police_verification: editedMember.has_police_verification,
            has_noc: editedMember.has_noc,
            has_id_proof: editedMember.has_id_proof,
            has_electricity_bill: editedMember.has_electricity_bill,
            has_property_tax: editedMember.has_property_tax,
            has_maintenance_receipt: editedMember.has_maintenance_receipt,
            remarks: editedMember.remarks,
          })
          .eq('id', member.id);
  
        if (error) throw error;
        
        // Update auth_users table if the auth_user_id exists
        if (editedMember.auth_user_id) {
          // Determine the user role based on member_type
          let userRole;
          switch (editedMember.member_type) {
            case 'sct':
              userRole = 'SCT';
              break;
            case 'committee':
              userRole = 'COMMITTEE';
              break;
            case 'tenant':
              userRole = 'TENANT';
              break;
            default:
              userRole = 'MEMBER';
          }
          
          const { error: authError } = await supabase
            .from('auth_users')
            .update({
              name: editedMember.flat_owner_name || editedMember.tenant_name,
              email: editedMember.email,
              phone: editedMember.phone,
              role: userRole
            })
            .eq('id', editedMember.auth_user_id);
            
          if (authError) {
            console.error('Error updating auth user:', authError);
            toast.error('Member updated but failed to update user account');
          }
        }
  
        // Fetch updated member details
        const { data: updatedMember, error: fetchError } = await supabase
          .from('society_members')
          .select('*')
          .eq('id', member.id)
          .single();
  
        if (fetchError) throw fetchError;
  
        setEditedMember(updatedMember);
        toast.success('Member details updated successfully');
      } catch (error) {
        console.error('Error updating member details:', error);
        toast.error('Failed to update member details');
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (editedMember) {
      setEditedMember({...editedMember, [name]: value});
    }
  };

  const handleEditFamilyMember = (familyMemberId: string) => {
    setEditingFamilyMemberId(familyMemberId);
    setIsFamilyMemberFormOpen(true);
  };

  const handleDeleteFamilyMember = async (familyMemberId: string) => {
    try {
      const { error } = await supabase
        .from('family_members')
        .delete()
        .eq('id', familyMemberId);
        
      if (error) throw error;
      
      // Update the local family members state
      setFamilyMembers(familyMembers.filter(member => member.id !== familyMemberId));
      toast.success('Family member deleted successfully');
    } catch (error) {
      console.error('Error deleting family member:', error);
      toast.error('Failed to delete family member');
    }
  };

  // Determine the current user role (SCT, COMMITTEE, MEMBER, etc.)
  const getUserRole = () => {
    if (!roleHistory || roleHistory.length === 0) return 'Regular Member';
    
    // Sort by date descending and get the most recent role
    const sortedRoles = [...roleHistory].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    
    return sortedRoles[0].role || 'Regular Member';
  };

  const navigationItems = [
    { id: 'details', label: 'Flat Details', icon: Home },
    { id: 'family', label: 'Family Members', icon: Users },
    { id: 'ownership', label: 'Ownership', icon: Clock },
    { id: 'roles', label: 'Roles', icon: ShieldCheck }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[22cm] h-[15cm] p-0 flex overflow-hidden">
        <div className="w-[200px] border-r bg-muted p-4">
          <div className="mb-6 pt-2">
            <h3 className="font-semibold">{editedMember?.flat_owner_name}</h3>
            <p className="text-sm text-gray-500">{editedMember?.wing_building_no} {editedMember?.flat_number}</p>
          </div>
          <div className="space-y-1">
            {navigationItems.map(item => (
              <Button 
                key={item.id}
                variant={activeSection === item.id ? "secondary" : "ghost"} 
                className="w-full justify-start text-left"
                onClick={() => setActiveSection(item.id)}
              >
                <item.icon className="h-4 w-4 mr-2" />
                {item.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">
              {navigationItems.find(item => item.id === activeSection)?.label}
            </h2>
            
            {activeSection === 'details' && (
              <div className="space-x-2">
                <Button variant="outline" size="sm" onClick={handleEdit}>
                  <Edit className="h-4 w-4 mr-1" />
                  {isEditMode ? 'Save' : 'Edit'}
                </Button>
                <Button 
                  variant={editedMember?.status === 'active' ? 'destructive' : 'default'} 
                  size="sm"
                  onClick={handleChangeStatus}
                >
                  {editedMember?.status === 'active' ? (
                    <X className="h-4 w-4 mr-1" />
                  ) : (
                    <ClipboardCheck className="h-4 w-4 mr-1" />
                  )}
                  {editedMember?.status === 'active' ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            )}
            
            {activeSection === 'family' && (
              <Button size="sm" onClick={() => setIsFamilyMemberFormOpen(true)}>
                <UserPlus className="h-4 w-4 mr-1" />
                Add Member
              </Button>
            )}
            
            {activeSection === 'ownership' && (
              <Button size="sm" onClick={() => setIsOwnershipFormOpen(true)}>
                <ArrowDownUp className="h-4 w-4 mr-1" />
                Add Record
              </Button>
            )}
            
            {activeSection === 'roles' && (
              <Button size="sm" onClick={() => setIsRoleChangeFormOpen(true)}>
                <History className="h-4 w-4 mr-1" />
                Change Role
              </Button>
            )}
          </div>

          {activeSection === 'details' && (
            <div className="space-y-4">
              <div className="mb-2">
                <Badge 
                  variant={editedMember?.status === 'active' ? 'default' : 'outline'}
                  className={editedMember?.status === 'active' ? 'bg-green-500 text-white hover:bg-green-600' : ''}
                >
                  {editedMember?.status}
                </Badge>
              </div>
              
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Member Type</TableCell>
                    <TableCell className="capitalize">
                      {isEditMode ? (
                        <select
                          name="member_type" 
                          value={editedMember?.member_type || 'regular'}
                          onChange={(e) => handleInputChange({ target: { name: 'member_type', value: e.target.value } } as any)}
                          className="border p-1 rounded w-full"
                        >
                          <option value="regular">Regular Member</option>
                          <option value="committee">Committee Member</option>
                          <option value="sct">SCT Member</option>
                          <option value="tenant">Tenant Member</option>
                        </select>
                      ) : (
                        editedMember?.member_type
                      )}
                    </TableCell>
                    <TableCell className="font-medium">Flat/Wing</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            name="wing_building_no" 
                            value={editedMember?.wing_building_no || ''} 
                            onChange={handleInputChange}
                            className="border p-1 rounded w-1/2"
                          />
                          <input 
                            type="text" 
                            name="flat_number" 
                            value={editedMember?.flat_number || ''} 
                            onChange={handleInputChange}
                            className="border p-1 rounded w-1/2"
                          />
                        </div>
                      ) : (
                        `${editedMember?.wing_building_no} ${editedMember?.flat_number}`
                      )}
                    </TableCell>
                  </TableRow>
                  
                  {(editedMember?.member_type === 'tenant' || (isEditMode && editedMember?.member_type === 'tenant')) ? (
                    <>
                      <TableRow>
                        <TableCell className="font-medium">Owner Name</TableCell>
                        <TableCell>
                          {isEditMode ? (
                            <input
                              type="text"
                              name="flat_owner_name"
                              value={editedMember?.flat_owner_name || ''}
                              onChange={handleInputChange}
                              className="border p-1 rounded w-full"
                            />
                          ) : (
                            editedMember?.flat_owner_name
                          )}
                        </TableCell>
                        <TableCell className="font-medium">Owner Contact</TableCell>
                        <TableCell>
                          {isEditMode ? (
                            <input
                              type="text"
                              name="owner_contact"
                              value={editedMember?.owner_contact || ''}
                              onChange={handleInputChange}
                              className="border p-1 rounded w-full"
                            />
                          ) : (
                            editedMember?.owner_contact || editedMember?.phone
                          )}
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Tenant Name</TableCell>
                        <TableCell>
                          {isEditMode ? (
                            <input
                              type="text"
                              name="tenant_name"
                              value={editedMember?.tenant_name || ''}
                              onChange={handleInputChange}
                              className="border p-1 rounded w-full"
                            />
                          ) : (
                            editedMember?.tenant_name
                          )}
                        </TableCell>
                        <TableCell className="font-medium">Tenant Contact</TableCell>
                        <TableCell>
                          {isEditMode ? (
                            <input
                              type="text"
                              name="tenant_contact"
                              value={editedMember?.tenant_contact || ''}
                              onChange={handleInputChange}
                              className="border p-1 rounded w-full"
                            />
                          ) : (
                            editedMember?.tenant_contact
                          )}
                        </TableCell>
                      </TableRow>
                    </>
                  ) : (
                    <TableRow>
                      <TableCell className="font-medium">Owner Name</TableCell>
                      <TableCell>
                        {isEditMode ? (
                          <input
                            type="text"
                            name="flat_owner_name"
                            value={editedMember?.flat_owner_name || ''}
                            onChange={handleInputChange}
                            className="border p-1 rounded w-full"
                          />
                        ) : (
                          editedMember?.flat_owner_name
                        )}
                      </TableCell>
                      <TableCell className="font-medium">Owner Contact</TableCell>
                      <TableCell>
                        {isEditMode ? (
                          <input
                            type="text"
                            name="owner_contact"
                            value={editedMember?.owner_contact || ''}
                            onChange={handleInputChange}
                            className="border p-1 rounded w-full"
                          />
                        ) : (
                          editedMember?.owner_contact || editedMember?.phone
                        )}
                      </TableCell>
                    </TableRow>
                  )}

                  <TableRow>
                    <TableCell className="font-medium">Phone</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <input
                          type="text"
                          name="phone"
                          value={editedMember?.phone || ''}
                          onChange={handleInputChange}
                          className="border p-1 rounded w-full"
                        />
                      ) : (
                        editedMember?.phone
                      )}
                    </TableCell>
                    <TableCell className="font-medium">Email</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <input
                          type="email"
                          name="email"
                          value={editedMember?.email || ''}
                          onChange={handleInputChange}
                          className="border p-1 rounded w-full"
                        />
                      ) : (
                        editedMember?.email || '-'
                      )}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Flat Type</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <input
                          type="text"
                          name="flat_type"
                          value={editedMember?.flat_type || ''}
                          onChange={handleInputChange}
                          className="border p-1 rounded w-full"
                        />
                      ) : (
                        editedMember?.flat_type || '-'
                      )}
                    </TableCell>
                    <TableCell className="font-medium">Flat Area</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <input
                          type="number"
                          name="flat_area_sqft"
                          value={editedMember?.flat_area_sqft || ''}
                          onChange={handleInputChange}
                          className="border p-1 rounded w-full"
                        />
                      ) : (
                        editedMember?.flat_area_sqft ? `${editedMember.flat_area_sqft} sqft` : '-'
                      )}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">4-Wheelers</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <input
                          type="number"
                          name="four_wheelers"
                          value={editedMember?.four_wheelers || 0}
                          onChange={handleInputChange}
                          className="border p-1 rounded w-full"
                        />
                      ) : (
                        editedMember?.four_wheelers || 0
                      )}
                    </TableCell>
                    <TableCell className="font-medium">2-Wheelers</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <input
                          type="number"
                          name="two_wheelers"
                          value={editedMember?.two_wheelers || 0}
                          onChange={handleInputChange}
                          className="border p-1 rounded w-full"
                        />
                      ) : (
                        editedMember?.two_wheelers || 0
                      )}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Has Maid</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <select
                          name="has_maid"
                          value={editedMember?.has_maid ? 'true' : 'false'}
                          onChange={(e) => {
                            const value = e.target.value === 'true';
                            handleInputChange({ target: { name: 'has_maid', value: value.toString() } } as any);
                          }}
                          className="border p-1 rounded w-full"
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : (
                        editedMember?.has_maid ? 'Yes' : 'No'
                      )}
                    </TableCell>
                    <TableCell className="font-medium">Has Pet</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <select
                          name="has_pet"
                          value={editedMember?.has_pet ? 'true' : 'false'}
                          onChange={(e) => {
                            const value = e.target.value === 'true';
                            handleInputChange({ target: { name: 'has_pet', value: value.toString() } } as any);
                          }}
                          className="border p-1 rounded w-full"
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : (
                        editedMember?.has_pet ? 'Yes' : 'No'
                      )}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Share Certificate</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <select
                          name="has_share_certificate"
                          value={editedMember?.has_share_certificate ? 'true' : 'false'}
                          onChange={(e) => {
                            const value = e.target.value === 'true';
                            handleInputChange({ target: { name: 'has_share_certificate', value: value.toString() } } as any);
                          }}
                          className="border p-1 rounded w-full"
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : (
                        editedMember?.has_share_certificate ? 'Yes' : 'No'
                      )}
                    </TableCell>
                    <TableCell className="font-medium">Stilt Parking</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <select
                          name="stilt"
                          value={editedMember?.stilt ? 'true' : 'false'}
                          onChange={(e) => {
                            const value = e.target.value === 'true';
                            handleInputChange({ target: { name: 'stilt', value: value.toString() } } as any);
                          }}
                          className="border p-1 rounded w-full"
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : (
                        editedMember?.stilt ? 'Yes' : 'No'
                      )}
                    </TableCell>
                  </TableRow>
                  {(editedMember?.member_type === 'tenant' || (isEditMode && editedMember?.member_type === 'tenant')) && (
                    <>
                      <TableRow>
                        <TableCell className="font-medium">Rent Agreement</TableCell>
                        <TableCell>
                          {isEditMode ? (
                            <select
                              name="has_rent_agreement"
                              value={editedMember?.has_rent_agreement ? 'true' : 'false'}
                              onChange={(e) => {
                                const value = e.target.value === 'true';
                                handleInputChange({ target: { name: 'has_rent_agreement', value: value.toString() } } as any);
                              }}
                              className="border p-1 rounded w-full"
                            >
                              <option value="true">Yes</option>
                              <option value="false">No</option>
                            </select>
                          ) : (
                            editedMember?.has_rent_agreement ? 'Yes' : 'No'
                          )}
                        </TableCell>
                        <TableCell className="font-medium">Police Verification</TableCell>
                        <TableCell>
                          {isEditMode ? (
                            <select
                              name="has_police_verification"
                              value={editedMember?.has_police_verification ? 'true' : 'false'}
                              onChange={(e) => {
                                const value = e.target.value === 'true';
                                handleInputChange({ target: { name: 'has_police_verification', value: value.toString() } } as any);
                              }}
                              className="border p-1 rounded w-full"
                            >
                              <option value="true">Yes</option>
                              <option value="false">No</option>
                            </select>
                          ) : (
                            editedMember?.has_police_verification ? 'Yes' : 'No'
                          )}
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">NOC</TableCell>
                        <TableCell>
                          {isEditMode ? (
                            <select
                              name="has_noc"
                              value={editedMember?.has_noc ? 'true' : 'false'}
                              onChange={(e) => {
                                const value = e.target.value === 'true';
                                handleInputChange({ target: { name: 'has_noc', value: value.toString() } } as any);
                              }}
                              className="border p-1 rounded w-full"
                            >
                              <option value="true">Yes</option>
                              <option value="false">No</option>
                            </select>
                          ) : (
                            editedMember?.has_noc ? 'Yes' : 'No'
                          )}
                        </TableCell>
                        <TableCell className="font-medium">ID Proof</TableCell>
                        <TableCell>
                          {isEditMode ? (
                            <select
                              name="has_id_proof"
                              value={editedMember?.has_id_proof ? 'true' : 'false'}
                              onChange={(e) => {
                                const value = e.target.value === 'true';
                                handleInputChange({ target: { name: 'has_id_proof', value: value.toString() } } as any);
                              }}
                              className="border p-1 rounded w-full"
                            >
                              <option value="true">Yes</option>
                              <option value="false">No</option>
                            </select>
                          ) : (
                            editedMember?.has_id_proof ? 'Yes' : 'No'
                          )}
                        </TableCell>
                      </TableRow>
                    </>
                  )}
                  <TableRow>
                    <TableCell className="font-medium">Electricity Bill</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <select
                          name="has_electricity_bill"
                          value={editedMember?.has_electricity_bill ? 'true' : 'false'}
                          onChange={(e) => {
                            const value = e.target.value === 'true';
                            handleInputChange({ target: { name: 'has_electricity_bill', value: value.toString() } } as any);
                          }}
                          className="border p-1 rounded w-full"
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : (
                        editedMember?.has_electricity_bill ? 'Yes' : 'No'
                      )}
                    </TableCell>
                    <TableCell className="font-medium">Property Tax</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <select
                          name="has_property_tax"
                          value={editedMember?.has_property_tax ? 'true' : 'false'}
                          onChange={(e) => {
                            const value = e.target.value === 'true';
                            handleInputChange({ target: { name: 'has_property_tax', value: value.toString() } } as any);
                          }}
                          className="border p-1 rounded w-full"
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : (
                        editedMember?.has_property_tax ? 'Yes' : 'No'
                      )}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Maintenance Receipt</TableCell>
                    <TableCell>
                      {isEditMode ? (
                        <select
                          name="has_maintenance_receipt"
                          value={editedMember?.has_maintenance_receipt ? 'true' : 'false'}
                          onChange={(e) => {
                            const value = e.target.value === 'true';
                            handleInputChange({ target: { name: 'has_maintenance_receipt', value: value.toString() } } as any);
                          }}
                          className="border p-1 rounded w-full"
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : (
                        editedMember?.has_maintenance_receipt ? 'Yes' : 'No'
                      )}
                    </TableCell>
                    <TableCell></TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                  {editedMember?.remarks && (
                    <TableRow>
                      <TableCell className="font-medium">Remarks</TableCell>
                      <TableCell colSpan={3}>
                        {isEditMode ? (
                          <input
                            type="text"
                            name="remarks"
                            value={editedMember?.remarks || ''}
                            onChange={handleInputChange}
                            className="border p-1 rounded w-full"
                          />
                        ) : (
                          editedMember?.remarks
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          {activeSection === 'family' && (
            <div className="space-y-4">
              {familyMembers.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead>Sex</TableHead>
                      <TableHead>Relation</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {familyMembers.map((familyMember) => (
                      <TableRow key={familyMember.id}>
                        <TableCell>{familyMember.name}</TableCell>
                        <TableCell>{familyMember.age}</TableCell>
                        <TableCell className="capitalize">{familyMember.sex}</TableCell>
                        <TableCell>{familyMember.relation}</TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleEditFamilyMember(familyMember.id)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-red-500 hover:text-red-700"
                              onClick={() => handleDeleteFamilyMember(familyMember.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No family members added yet
                </div>
              )}
            </div>
          )}

          {activeSection === 'ownership' && (
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded-md mb-4">
                <h3 className="font-medium mb-2">Current Ownership Status</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-muted-foreground">Current Owner:</span>
                    <p className="font-medium">{editedMember?.flat_owner_name || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground">Member Type:</span>
                    <p className="font-medium capitalize">{editedMember?.member_type || 'Owner'}</p>
                  </div>
                </div>
              </div>
              
              {ownershipHistory.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Owner</TableHead>
                      <TableHead>Purchase Date</TableHead>
                      <TableHead>Sale Date</TableHead>
                      <TableHead>Change Type</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ownershipHistory.map((history) => (
                      <TableRow key={history.id}>
                        <TableCell>{history.owner_name}</TableCell>
                        <TableCell>{formatDate(history.purchase_date)}</TableCell>
                        <TableCell>{formatDate(history.sale_date)}</TableCell>
                        <TableCell>{history.change_type}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No ownership history records found
                </div>
              )}
            </div>
          )}

          {activeSection === 'roles' && (
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded-md mb-4">
                <h3 className="font-medium mb-2">Current Role Status</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-muted-foreground">Current Role:</span>
                    <p className="font-medium capitalize">{getUserRole()}</p>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground">Member Type:</span>
                    <p className="font-medium capitalize">{editedMember?.member_type || 'Regular'}</p>
                  </div>
                </div>
              </div>
              
              {roleHistory.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Changed By</TableHead>
                      <TableHead>Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roleHistory.map((history) => (
                      <TableRow key={history.id}>
                        <TableCell className="capitalize">{history.role}</TableCell>
                        <TableCell>{formatDate(history.date)}</TableCell>
                        <TableCell>{history.changed_by}</TableCell>
                        <TableCell>{history.remarks || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No role history records found
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default MemberDetailDialog;
