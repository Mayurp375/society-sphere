import { useState, useEffect } from 'react';
import { SocietyMember } from '@/lib/database.types';
import { getRoleHistory } from '@/lib/database-operations';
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
  ShieldCheck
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

  useEffect(() => {
    if (isOpen && member) {
      getRoleHistory(member.id).then(setRoleHistory).catch(error => {
        console.error('Failed to fetch role history:', error);
      });
      
      // TODO: Add API calls to fetch family members and ownership history
    }
  }, [isOpen, member]);

  const handleRoleChangeFormClose = () => {
    setIsRoleChangeFormOpen(false);
    if (member) {
      getRoleHistory(member.id).then(setRoleHistory);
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
      
      toast.success(`Member status changed to ${newStatus}`);
      // You might want to refresh the member data here
    } catch (error) {
      console.error('Error changing member status:', error);
      toast.error('Failed to update member status');
    }
  };

  const handleEdit = () => {
    // Placeholder for edit functionality
    toast.info('Edit functionality will be implemented soon');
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
            <h3 className="font-semibold">{member?.flat_owner_name}</h3>
            <p className="text-sm text-gray-500">{member?.wing_building_no} {member?.flat_number}</p>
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
                  Edit
                </Button>
                <Button 
                  variant={member?.status === 'active' ? 'destructive' : 'default'} 
                  size="sm"
                  onClick={handleChangeStatus}
                >
                  {member?.status === 'active' ? (
                    <X className="h-4 w-4 mr-1" />
                  ) : (
                    <ClipboardCheck className="h-4 w-4 mr-1" />
                  )}
                  {member?.status === 'active' ? 'Deactivate' : 'Activate'}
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
                  variant={member?.status === 'active' ? 'default' : 'outline'}
                  className={member?.status === 'active' ? 'bg-green-500 text-white hover:bg-green-600' : ''}
                >
                  {member?.status}
                </Badge>
              </div>
              
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Member Type</TableCell>
                    <TableCell className="capitalize">{member?.member_type}</TableCell>
                    <TableCell className="font-medium">Flat/Wing</TableCell>
                    <TableCell>{member?.wing_building_no} {member?.flat_number}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Owner Name</TableCell>
                    <TableCell>{member?.flat_owner_name}</TableCell>
                    <TableCell className="font-medium">Owner Contact</TableCell>
                    <TableCell>{member?.owner_contact || member?.phone}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Phone</TableCell>
                    <TableCell>{member?.phone}</TableCell>
                    <TableCell className="font-medium">Email</TableCell>
                    <TableCell>{member?.email || '-'}</TableCell>
                  </TableRow>
                  {member?.member_type === 'tenant' && (
                    <TableRow>
                      <TableCell className="font-medium">Tenant Name</TableCell>
                      <TableCell>{member?.tenant_name}</TableCell>
                      <TableCell className="font-medium">Tenant Contact</TableCell>
                      <TableCell>{member?.tenant_contact}</TableCell>
                    </TableRow>
                  )}
                  <TableRow>
                    <TableCell className="font-medium">Flat Type</TableCell>
                    <TableCell>{member?.flat_type || '-'}</TableCell>
                    <TableCell className="font-medium">Flat Area</TableCell>
                    <TableCell>{member?.flat_area_sqft ? `${member.flat_area_sqft} sqft` : '-'}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">4-Wheelers</TableCell>
                    <TableCell>{member?.four_wheelers || 0}</TableCell>
                    <TableCell className="font-medium">2-Wheelers</TableCell>
                    <TableCell>{member?.two_wheelers || 0}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Has Maid</TableCell>
                    <TableCell>{member?.has_maid ? 'Yes' : 'No'}</TableCell>
                    <TableCell className="font-medium">Has Pet</TableCell>
                    <TableCell>{member?.has_pet ? 'Yes' : 'No'}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Share Certificate</TableCell>
                    <TableCell>{member?.has_share_certificate ? 'Yes' : 'No'}</TableCell>
                    <TableCell className="font-medium">Stilt Parking</TableCell>
                    <TableCell>{member?.stilt ? 'Yes' : 'No'}</TableCell>
                  </TableRow>
                  {member?.member_type === 'tenant' && (
                    <>
                      <TableRow>
                        <TableCell className="font-medium">Rent Agreement</TableCell>
                        <TableCell>{member?.has_rent_agreement ? 'Yes' : 'No'}</TableCell>
                        <TableCell className="font-medium">Police Verification</TableCell>
                        <TableCell>{member?.has_police_verification ? 'Yes' : 'No'}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">NOC</TableCell>
                        <TableCell>{member?.has_noc ? 'Yes' : 'No'}</TableCell>
                        <TableCell className="font-medium">ID Proof</TableCell>
                        <TableCell>{member?.has_id_proof ? 'Yes' : 'No'}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Electricity Bill</TableCell>
                        <TableCell>{member?.has_electricity_bill ? 'Yes' : 'No'}</TableCell>
                        <TableCell className="font-medium">Property Tax</TableCell>
                        <TableCell>{member?.has_property_tax ? 'Yes' : 'No'}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Maintenance Receipt</TableCell>
                        <TableCell>{member?.has_maintenance_receipt ? 'Yes' : 'No'}</TableCell>
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                      </TableRow>
                    </>
                  )}
                  {member?.remarks && (
                    <TableRow>
                      <TableCell className="font-medium">Remarks</TableCell>
                      <TableCell colSpan={3}>{member.remarks}</TableCell>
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
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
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
              {ownershipHistory.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Owner</TableHead>
                      <TableHead>Buying Date</TableHead>
                      <TableHead>Transfer Date</TableHead>
                      <TableHead>Documents</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ownershipHistory.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>{record.owner_name}</TableCell>
                        <TableCell>{formatDate(record.buying_date)}</TableCell>
                        <TableCell>{formatDate(record.transfer_date)}</TableCell>
                        <TableCell>{record.has_documents ? 'Yes' : 'No'}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No ownership records added yet
                </div>
              )}
            </div>
          )}

          {activeSection === 'roles' && (
            <div className="space-y-4">
              {roleHistory.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roleHistory.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="capitalize">{record.role}</TableCell>
                        <TableCell>{formatDate(record.date)}</TableCell>
                        <TableCell>{record.remarks || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No role changes recorded yet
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
