
import React, { useState, useEffect } from 'react';
import { SocietyMember, FamilyMember, OwnershipHistory, RoleHistory } from '@/lib/database.types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, UserPlus, History, ArrowDownUp, ClipboardCheck, X } from 'lucide-react';
import { getFamilyMembers, getOwnershipHistory, getRoleHistory } from '@/lib/database-operations';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

import FamilyMemberForm from './FamilyMemberForm';
import OwnershipChangeForm from './OwnershipChangeForm';
import RoleChangeForm from './RoleChangeForm';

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
  const [activeTab, setActiveTab] = useState('details');
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [ownershipHistory, setOwnershipHistory] = useState<OwnershipHistory[]>([]);
  const [roleHistory, setRoleHistory] = useState<RoleHistory[]>([]);
  
  const [isFamilyMemberFormOpen, setIsFamilyMemberFormOpen] = useState(false);
  const [isOwnershipFormOpen, setIsOwnershipFormOpen] = useState(false);
  const [isRoleChangeFormOpen, setIsRoleChangeFormOpen] = useState(false);
  
  useEffect(() => {
    const fetchTabData = async () => {
      if (!member) return;
      
      try {
        if (activeTab === 'family') {
          const data = await getFamilyMembers(member.id);
          setFamilyMembers(data);
        } else if (activeTab === 'ownership') {
          const data = await getOwnershipHistory(member.id);
          setOwnershipHistory(data);
        } else if (activeTab === 'roles') {
          const data = await getRoleHistory(member.id);
          setRoleHistory(data);
        }
      } catch (error) {
        console.error(`Error fetching ${activeTab} data:`, error);
      }
    };
    
    if (isOpen && member) {
      fetchTabData();
    }
  }, [isOpen, member, activeTab]);
  
  const handleFamilyMemberFormClose = () => {
    setIsFamilyMemberFormOpen(false);
    if (member) {
      getFamilyMembers(member.id).then(setFamilyMembers);
    }
  };
  
  const handleOwnershipFormClose = () => {
    setIsOwnershipFormOpen(false);
    if (member) {
      getOwnershipHistory(member.id).then(setOwnershipHistory);
    }
  };
  
  const handleRoleChangeFormClose = () => {
    setIsRoleChangeFormOpen(false);
  };
  
  const handleRoleUpdated = () => {
    if (member) {
      getRoleHistory(member.id).then(setRoleHistory);
      // We should refresh the member data here, but for now we'll just close the dialog
      onClose();
    }
  };
  
  if (!member) {
    return null;
  }
  
  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };
  
  const getBadgeVariant = (status: string) => {
    return status === 'active' ? 'default' : 'outline';
  };
  
  const getBadgeClassName = (status: string) => {
    return status === 'active' ? 'bg-green-500 text-white hover:bg-green-600' : '';
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex justify-between items-center">
              <span>Member Details: {member.flat_number} {member.wing_building_no && `(${member.wing_building_no})`}</span>
              
              <div className="flex items-center gap-2">
                <Badge variant={getBadgeVariant(member.status)} className={getBadgeClassName(member.status)}>
                  {member.status}
                </Badge>
                
                <Button variant="outline" size="sm">
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </Button>
                
                <Button variant="outline" size="sm" className={member.status === 'active' ? 'text-red-500' : 'text-green-500'}>
                  {member.status === 'active' ? (
                    <X className="h-4 w-4 mr-1" />
                  ) : (
                    <ClipboardCheck className="h-4 w-4 mr-1" />
                  )}
                  {member.status === 'active' ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Tab Buttons */}
            <div className="flex border-b">
              <button 
                className={`px-4 py-2 ${activeTab === 'details' ? 'border-b-2 border-primary font-medium' : ''}`}
                onClick={() => setActiveTab('details')}
              >
                Details
              </button>
              <button 
                className={`px-4 py-2 ${activeTab === 'family' ? 'border-b-2 border-primary font-medium' : ''}`}
                onClick={() => setActiveTab('family')}
              >
                Family Members
              </button>
              <button 
                className={`px-4 py-2 ${activeTab === 'ownership' ? 'border-b-2 border-primary font-medium' : ''}`}
                onClick={() => setActiveTab('ownership')}
              >
                Ownership
              </button>
              <button 
                className={`px-4 py-2 ${activeTab === 'roles' ? 'border-b-2 border-primary font-medium' : ''}`}
                onClick={() => setActiveTab('roles')}
              >
                Roles
              </button>
            </div>
            
            {/* Tab Content */}
            <div className="p-2">
              {/* Details Tab */}
              {activeTab === 'details' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Owner Name</h3>
                      <p>{member.flat_owner_name || 'N/A'}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Contact</h3>
                      <p>{member.phone}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Email</h3>
                      <p>{member.email || 'N/A'}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Owner Contact</h3>
                      <p>{member.owner_contact || 'N/A'}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Member Type</h3>
                      <p className="capitalize">{member.member_type || 'Owner'}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    {member.member_type === 'tenant' && (
                      <>
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Tenant Name</h3>
                          <p>{member.tenant_name || 'N/A'}</p>
                        </div>
                        
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Tenant Contact</h3>
                          <p>{member.tenant_contact || 'N/A'}</p>
                        </div>
                      </>
                    )}
                    
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Flat Type</h3>
                      <p>{member.flat_type || 'N/A'}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Flat Area</h3>
                      <p>{member.flat_area_sqft ? `${member.flat_area_sqft} sq.ft` : 'N/A'}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Vehicles</h3>
                      <p>
                        {member.four_wheelers ? `${member.four_wheelers} Four-Wheeler${member.four_wheelers > 1 ? 's' : ''}, ` : ''}
                        {member.two_wheelers ? `${member.two_wheelers} Two-Wheeler${member.two_wheelers > 1 ? 's' : ''}` : ''}
                        {!member.four_wheelers && !member.two_wheelers ? 'None' : ''}
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Features</h3>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {member.stilt && (
                          <Badge variant="outline">Stilt Parking</Badge>
                        )}
                        {member.has_pet && (
                          <Badge variant="outline">Has Pet</Badge>
                        )}
                        {member.has_maid && (
                          <Badge variant="outline">Has Maid</Badge>
                        )}
                        {member.has_share_certificate && (
                          <Badge variant="outline">Share Certificate</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Family Members Tab */}
              {activeTab === 'family' && (
                <div>
                  <div className="flex justify-between mb-4">
                    <h3 className="text-lg font-medium">Family Members</h3>
                    <Button 
                      size="sm" 
                      onClick={() => setIsFamilyMemberFormOpen(true)}
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      Add Family Member
                    </Button>
                  </div>
                  
                  {familyMembers.length === 0 ? (
                    <p className="text-center py-4 text-muted-foreground">No family members added yet</p>
                  ) : (
                    <div className="border rounded-md">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sex</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Relation</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {familyMembers.map((familyMember) => (
                            <tr key={familyMember.id}>
                              <td className="px-4 py-3 whitespace-nowrap">{familyMember.name}</td>
                              <td className="px-4 py-3 whitespace-nowrap">{familyMember.age}</td>
                              <td className="px-4 py-3 whitespace-nowrap">{familyMember.sex}</td>
                              <td className="px-4 py-3 whitespace-nowrap">{familyMember.relation}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
              
              {/* Ownership Tab */}
              {activeTab === 'ownership' && (
                <div>
                  <div className="flex justify-between mb-4">
                    <h3 className="text-lg font-medium">Ownership History</h3>
                    <Button 
                      size="sm" 
                      onClick={() => setIsOwnershipFormOpen(true)}
                    >
                      <ArrowDownUp className="h-4 w-4 mr-2" />
                      Change Ownership
                    </Button>
                  </div>
                  
                  {ownershipHistory.length === 0 ? (
                    <p className="text-center py-4 text-muted-foreground">No ownership history records found</p>
                  ) : (
                    <div className="border rounded-md">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Owner Name</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Buying Date</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Transfer Date</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Documents</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {ownershipHistory.map((record) => (
                            <tr key={record.id}>
                              <td className="px-4 py-3 whitespace-nowrap">{record.owner_name}</td>
                              <td className="px-4 py-3 whitespace-nowrap">{formatDate(record.buying_date)}</td>
                              <td className="px-4 py-3 whitespace-nowrap">{formatDate(record.transfer_date)}</td>
                              <td className="px-4 py-3 whitespace-nowrap">{record.has_documents ? 'Yes' : 'No'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
              
              {/* Roles Tab */}
              {activeTab === 'roles' && (
                <div>
                  <div className="flex justify-between mb-4">
                    <h3 className="text-lg font-medium">Role History</h3>
                    <Button 
                      size="sm" 
                      onClick={() => setIsRoleChangeFormOpen(true)}
                    >
                      <History className="h-4 w-4 mr-2" />
                      Change Role
                    </Button>
                  </div>
                  
                  {roleHistory.length === 0 ? (
                    <p className="text-center py-4 text-muted-foreground">No role history records found</p>
                  ) : (
                    <div className="border rounded-md">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {roleHistory.map((record) => (
                            <tr key={record.id}>
                              <td className="px-4 py-3 whitespace-nowrap">{record.role}</td>
                              <td className="px-4 py-3 whitespace-nowrap">{formatDate(record.date)}</td>
                              <td className="px-4 py-3 whitespace-nowrap">{record.remarks || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {member && (
        <>
          <FamilyMemberForm 
            isOpen={isFamilyMemberFormOpen} 
            onClose={handleFamilyMemberFormClose} 
            societyMemberId={member.id}
          />
          
          <OwnershipChangeForm 
            isOpen={isOwnershipFormOpen} 
            onClose={handleOwnershipFormClose} 
            societyMemberId={member.id}
          />
          
          <RoleChangeForm 
            isOpen={isRoleChangeFormOpen} 
            onClose={handleRoleChangeFormClose} 
            societyMemberId={member.id}
            currentRole={member.member_type || 'Regular Member'}
            onRoleUpdated={handleRoleUpdated}
          />
        </>
      )}
    </>
  );
};

export default MemberDetailDialog;
