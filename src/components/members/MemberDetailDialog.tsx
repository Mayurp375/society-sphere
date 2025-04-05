
import { useState } from 'react';
import { SocietyMember } from '@/lib/database.types';
import { getRoleHistory } from '@/lib/database-operations';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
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
import { Edit, UserPlus, History, ArrowDownUp, ClipboardCheck, X } from 'lucide-react';

interface MemberDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: SocietyMember | null;
}

export function MemberDetailDialog({ isOpen, onClose, member }: MemberDetailDialogProps) {
  const [activeTab, setActiveTab] = useState('details');
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const [ownershipHistory, setOwnershipHistory] = useState<any[]>([]);
  const [roleHistory, setRoleHistory] = useState<any[]>([]);
  const [isFamilyMemberFormOpen, setIsFamilyMemberFormOpen] = useState(false);
  const [isOwnershipFormOpen, setIsOwnershipFormOpen] = useState(false);
  const [isRoleChangeFormOpen, setIsRoleChangeFormOpen] = useState(false);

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

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-[90%] sm:w-[80%] md:w-[70%] lg:w-[60%] xl:max-w-5xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {member?.flat_owner_name} 
            <span className="text-sm font-normal text-gray-500 ml-2">
              ({member?.wing_building_no} {member?.flat_number})
            </span>
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6">
          <Tabs defaultValue="details" value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-4 mb-6">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="family">Family</TabsTrigger>
              <TabsTrigger value="ownership">Ownership</TabsTrigger>
              <TabsTrigger value="roles">Roles</TabsTrigger>
            </TabsList>

            <TabsContent value="details">
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <Badge 
                    variant={member?.status === 'active' ? 'default' : 'outline'}
                    className={member?.status === 'active' ? 'bg-green-500 text-white hover:bg-green-600' : ''}
                  >
                    {member?.status}
                  </Badge>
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
            </TabsContent>

            <TabsContent value="family">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Family Members</h3>
                  <Button size="sm" onClick={() => setIsFamilyMemberFormOpen(true)}>
                    <UserPlus className="h-4 w-4 mr-1" />
                    Add Member
                  </Button>
                </div>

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
            </TabsContent>

            <TabsContent value="ownership">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Ownership History</h3>
                  <Button size="sm" onClick={() => setIsOwnershipFormOpen(true)}>
                    <ArrowDownUp className="h-4 w-4 mr-1" />
                    Add Record
                  </Button>
                </div>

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
            </TabsContent>

            <TabsContent value="roles">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Role History</h3>
                  <Button size="sm" onClick={() => setIsRoleChangeFormOpen(true)}>
                    <History className="h-4 w-4 mr-1" />
                    Change Role
                  </Button>
                </div>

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
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default MemberDetailDialog;
