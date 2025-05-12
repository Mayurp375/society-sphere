import React, { useState, useEffect } from 'react';
import { SocietyMember } from '@/lib/database.types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/utils';
import { Edit, Save } from 'lucide-react';
import { DocumentVerificationPanel } from './DocumentVerificationPanel';
import { DocumentRangeDialog } from './DocumentRangeDialog';

interface FlatInfoDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: SocietyMember | null;
}

const FlatInfoDialog = ({ isOpen, onClose, member }: FlatInfoDialogProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [editedData, setEditedData] = useState<Partial<SocietyMember>>({});
  const [regNumber, setRegNumber] = useState('');
  const [isCommitteeMember, setIsCommitteeMember] = useState(false);
  const [showRangeDialog, setShowRangeDialog] = useState(false);
  const [authEmail, setAuthEmail] = useState<string>('');

  if (!member) return null;

  const isTenant = member.member_type === 'tenant' || editedData.member_type === 'tenant';

  useEffect(() => {
    const checkCommitteeMember = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('society_members')
          .select('member_type')
          .eq('auth_user_id', user.id)
          .single();
        
        setIsCommitteeMember(data?.member_type === 'committee' || data?.member_type === 'sct');
      }
    };
    
    checkCommitteeMember();
  }, []);

  useEffect(() => {
    if (member) {
      setEditedData({});
      setRegNumber(member.registration_number || '');
    }
  }, [member]);

  // Fetch email from auth_users when member changes
  useEffect(() => {
    const fetchAuthEmail = async () => {
      if (member?.auth_user_id) {
        const { data, error } = await supabase
          .from('auth_users')
          .select('email')
          .eq('id', member.auth_user_id)
          .single();
        if (!error && data?.email) {
          setAuthEmail(data.email);
        } else {
          setAuthEmail(member.email || '');
        }
      } else {
        setAuthEmail(member?.email || '');
      }
    };
    fetchAuthEmail();
  }, [member]);

  const handleSave = async () => {
    if (!member) return;
    setIsLoading(true);

    try {
      // Convert boolean fields to numbers for maintenance_charge and parking_charges
      const updateData: any = {
        ...editedData,
        registration_number: regNumber,
      };
      if (typeof updateData.maintenance_charge === 'boolean') {
        updateData.maintenance_charge = updateData.maintenance_charge ? 1 : 0;
      }
      if (typeof updateData.parking_charges === 'boolean') {
        updateData.parking_charges = updateData.parking_charges ? 1 : 0;
      }

      const { error } = await supabase
        .from('society_members')
        .update(updateData)
        .eq('id', member.id);

      if (error) throw error;

      toast.success('Information updated successfully');
      setIsEditing(false);
      // Refresh the table by closing the dialog (parent should refetch)
      if (onClose) onClose();
    } catch (error: any) {
      console.error('Error updating member:', error);
      toast.error(error.message || 'Failed to update information');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (field: keyof SocietyMember, value: any) => {
    setEditedData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const renderEditableCell = (field: keyof SocietyMember, value: any, type: string = 'text') => {
    // Add maxLength and pattern for phone/owner_contact fields
    const isPhoneField = field === 'phone' || field === 'owner_contact';
    // For email field, always use authEmail as value
    if (isEditing && field === 'email') {
      return (
        <Input
          type="email"
          value={authEmail}
          disabled
        />
      );
    }
    if (!isEditing && field === 'email') {
      return authEmail || 'N/A';
    }
    if (isEditing) {
      return (
        <Input
          type={type}
          value={editedData[field] ?? value ?? ''}
          onChange={(e) => {
            let val = e.target.value;
            // Only allow digits and max 10 for phone/owner_contact
            if (isPhoneField) {
              val = val.replace(/\D/g, '').slice(0, 10);
            }
            handleEdit(field, val);
          }}
          maxLength={isPhoneField ? 10 : undefined}
          pattern={isPhoneField ? '[0-9]{10}' : undefined}
        />
      );
    }
    return value ?? 'N/A';
  };

  const renderRegNumber = () => {
    if (isEditing) {
      return (
        <Input
          value={regNumber}
          onChange={(e) => setRegNumber(e.target.value)}
        />
      );
    }
    return regNumber || 'N/A';
  };

  const renderYesNo = (value: boolean | null | undefined) => {
    if (value === null || value === undefined) return 'No';
    return value ? 'Yes' : 'No';
  };

  // Add new subscription for real-time updates
  useEffect(() => {
    if (!member) return;

    const channel = supabase
      .channel('society_members_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'society_members',
          filter: `id=eq.${member.id}`
        },
        (payload) => {
          console.log('Member updated:', payload);
          if (onClose) {
            onClose();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [member, onClose]);

  const onSubmit = async (values: any) => {
    if (!member) return;
    
    setIsLoading(true);
    
    try {
      // First update the auth_user if it exists
      if (member.auth_user_id) {
        const { error: authError } = await supabase
          .from('auth_users')
          .update({
            name: values.name,
            email: values.email,
            phone: values.phone
          })
          .eq('id', member.auth_user_id);
          
        if (authError) throw authError;
      }
      
      // Now update the society_member with real-time trigger
      const { error: memberError } = await supabase
        .from('society_members')
        .update({
          phone: values.phone,
          member_type: values.member_type,
          remarks: values.remarks,
          email: values.email,
          flat_owner_name: values.name,
          updated_at: new Date().toISOString() // Add updated timestamp
        })
        .eq('id', member.id);
        
      if (memberError) throw memberError;
      
      toast.success('Member updated successfully');
      
      // Call the update callback to refresh the member list
      if (onClose) {
        onClose();
      }
      
      onClose();
      
    } catch (error: any) {
      console.error('Error updating member:', error);
      toast.error(error.message || 'Failed to update member');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Flat Information</DialogTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (isEditing) {
                  handleSave();
                } else {
                  setIsEditing(true);
                }
              }}
              disabled={isLoading}
            >
              {isEditing ? (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </>
              ) : (
                <>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </>
              )}
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">
              {member.wing_building_no} {member.flat_number}
            </h3>
          </div>

          <Table>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Flat Number</TableCell>
                <TableCell>{renderEditableCell('flat_number', member.flat_number)}</TableCell>
                <TableCell className="font-medium">Wing/Building</TableCell>
                <TableCell>{renderEditableCell('wing_building_no', member.wing_building_no || 'N/A')}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Flat Type</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['flat_type'] ?? member.flat_type ?? ''}
                      onChange={(e) => handleEdit('flat_type', e.target.value)}
                      className="border rounded px-8 py-2"
                    >
                      <option value="">Select Flat Type</option>
                      <option value="1RK">1RK</option>
                      <option value="1BHK">1BHK</option>
                      <option value="2BHK">2BHK</option>
                      <option value="3BHK">3BHK</option>
                      <option value="4BHK">4BHK</option>
                      <option value="Penthouse">Penthouse</option>
                    </select>
                  ) : (
                    member.flat_type || 'N/A'
                  )}
                </TableCell>
                <TableCell className="font-medium">Flat Area</TableCell>
                <TableCell>{renderEditableCell('flat_area_sqft', member.flat_area_sqft ? `${member.flat_area_sqft} sqft` : 'N/A')}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Member Type</TableCell>
                <TableCell className="capitalize">
                  {isEditing ? (
                    <select
                      value={editedData['member_type'] ?? member.member_type ?? ''}
                      onChange={(e) => handleEdit('member_type', e.target.value)}
                      className="border rounded px-2 py-1"
                    >
                      <option value="regular">Regular</option>
                      <option value="committee">Committee</option>
                      <option value="sct">SCT</option>
                      <option value="tenant">Tenant</option>
                    </select>
                  ) : (
                    member.member_type || 'Regular'
                  )}
                </TableCell>
              </TableRow>

              {isTenant ? (
                <>
                  <TableRow>
                    <TableCell colSpan={4} className="pb-0">
                      <Separator className="my-2" />
                      <h4 className="font-semibold text-md">Owner Information</h4>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Owner Name</TableCell>
                    <TableCell>{renderEditableCell('flat_owner_name', member.flat_owner_name || 'N/A')}</TableCell>
                    <TableCell className="font-medium">Owner Contact</TableCell>
                    <TableCell>{renderEditableCell('owner_contact', member.owner_contact || 'N/A')}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={4} className="pb-0">
                      <Separator className="my-2" />
                      <h4 className="font-semibold text-md">Tenant Information</h4>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Tenant Name</TableCell>
                    <TableCell>{renderEditableCell('tenant_name', member.tenant_name || 'N/A')}</TableCell>
                    <TableCell className="font-medium">Tenant Contact</TableCell>
                    <TableCell>{renderEditableCell('tenant_contact', member.tenant_contact || 'N/A')}</TableCell>
                  </TableRow>
                  {/* Additional Documents for Tenant */}
                  <TableRow>
                    <TableCell className="font-medium">NOC</TableCell>
                    <TableCell>
                      {isEditing ? (
                        <select
                          value={editedData['has_noc'] !== undefined ? (editedData['has_noc'] ? 'Yes' : 'No') : (member.has_noc ? 'Yes' : 'No')}
                          onChange={(e) => handleEdit('has_noc', e.target.value === 'Yes')}
                          className="border rounded px-2 py-1"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      ) : (
                        renderYesNo(member.has_noc)
                      )}
                    </TableCell>
                    <TableCell className="font-medium">Rent Agreement</TableCell>
                    <TableCell>
                      {isEditing ? (
                        <select
                          value={editedData['has_rent_agreement'] !== undefined ? (editedData['has_rent_agreement'] ? 'Yes' : 'No') : (member.has_rent_agreement ? 'Yes' : 'No')}
                          onChange={(e) => handleEdit('has_rent_agreement', e.target.value === 'Yes')}
                          className="border rounded px-2 py-1"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      ) : (
                        renderYesNo(member.has_rent_agreement)
                      )}
                    </TableCell>
                  </TableRow>
                </>
              ) : (
                <TableRow>
                  <TableCell className="font-medium">Owner Name</TableCell>
                  <TableCell>{renderEditableCell('flat_owner_name', member.flat_owner_name || 'N/A')}</TableCell>
                  <TableCell className="font-medium">Owner Contact</TableCell>
                  <TableCell>{renderEditableCell('owner_contact', member.owner_contact || 'N/A')}</TableCell>
                </TableRow>
              )}

              <TableRow>
                <TableCell className="font-medium">Email</TableCell>
                <TableCell>{renderEditableCell('email', member.email || 'N/A')}</TableCell>
                <TableCell className="font-medium">Phone</TableCell>
                <TableCell>{renderEditableCell('phone', member.phone || 'N/A')}</TableCell>
              </TableRow>
              {/* <TableRow>
                <TableCell className="font-medium">User ID</TableCell>
                <TableCell>{member.user_id || 'N/A'}</TableCell>
                <TableCell className="font-medium">Auth User ID</TableCell>
                <TableCell>{member.auth_user_id || 'N/A'}</TableCell>
              </TableRow> */}
              <TableRow>
                <TableCell className="font-medium">Created At</TableCell>
                <TableCell>{member.created_at ? formatDate(member.created_at) : 'N/A'}</TableCell>
                <TableCell className="font-medium">Status</TableCell>
                <TableCell className="capitalize">{member.status || 'N/A'}</TableCell>
              </TableRow>

              <TableRow className=''>
                <TableCell colSpan={4} className="pb-0">
                  <h4 className="font-semibold  text-md">Financial Information</h4>
                  <Separator className="my-2" />
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Maintenance Charge</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={
                        editedData['maintenance_charge'] !== undefined
                          ? (editedData['maintenance_charge'] ? 'Yes' : 'No')
                          : (member.maintenance_charge ? 'Yes' : 'No')
                      }
                      onChange={(e) => handleEdit('maintenance_charge', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.maintenance_charge)
                  )}
                </TableCell>
                <TableCell className="font-medium">Parking Charges</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={
                        editedData['parking_charges'] !== undefined
                          ? (editedData['parking_charges'] ? 'Yes' : 'No')
                          : (member.parking_charges ? 'Yes' : 'No')
                      }
                      onChange={(e) => handleEdit('parking_charges', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.parking_charges)
                  )}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Stilt Parking</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['stilt'] !== undefined ? (editedData['stilt'] ? 'Yes' : 'No') : (member.stilt ? 'Yes' : 'No')}
                      onChange={(e) => handleEdit('stilt', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.stilt)
                  )}
                </TableCell>
              </TableRow>

              <TableRow className=''>
                <TableCell colSpan={4} className="pb-0">
                  <h4 className="font-semibold text-md">Vehicle Information</h4>
                  <Separator className="my-2" />
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Four Wheelers</TableCell>
                <TableCell>{renderEditableCell('four_wheelers', member.four_wheelers || '0')}</TableCell>
                <TableCell className="font-medium">Two Wheelers</TableCell>
                <TableCell>{renderEditableCell('two_wheelers', member.two_wheelers || '0')}</TableCell>
              </TableRow>

              <TableRow className=''>
                <TableCell colSpan={4} className="pb-0">
                  <h4 className="font-semibold text-md">Household Information</h4>
                  <Separator className="my-2" />
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Has Pet</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['has_pet'] !== undefined ? (editedData['has_pet'] ? 'Yes' : 'No') : (member.has_pet ? 'Yes' : 'No')}
                      onChange={(e) => handleEdit('has_pet', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.has_pet)
                  )}
                </TableCell>
                <TableCell className="font-medium">Has Maid</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['has_maid'] !== undefined ? (editedData['has_maid'] ? 'Yes' : 'No') : (member.has_maid ? 'Yes' : 'No')}
                      onChange={(e) => handleEdit('has_maid', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.has_maid)
                  )}
                </TableCell>
              </TableRow>

              <TableRow className=''>
                <TableCell colSpan={4} className="pb-0">
                  <h4 className="font-semibold text-md">Document Information</h4>
                  <Separator className="my-2" />
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Share Certificate</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['has_share_certificate'] !== undefined ? (editedData['has_share_certificate'] ? 'Yes' : 'No') : (member.has_share_certificate ? 'Yes' : 'No')}
                      onChange={(e) => handleEdit('has_share_certificate', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.has_share_certificate)
                  )}
                </TableCell>
                <TableCell className="font-medium">Property Tax</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['has_property_tax'] !== undefined ? (editedData['has_property_tax'] ? 'Yes' : 'No') : (member.has_property_tax ? 'Yes' : 'No')}
                      onChange={(e) => handleEdit('has_property_tax', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.has_property_tax)
                  )}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Maintenance Receipt</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['has_maintenance_receipt'] !== undefined ? (editedData['has_maintenance_receipt'] ? 'Yes' : 'No') : (member.has_maintenance_receipt ? 'Yes' : 'No')}
                      onChange={(e) => handleEdit('has_maintenance_receipt', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.has_maintenance_receipt)
                  )}
                </TableCell>
                <TableCell className="font-medium">Electricity Bill</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['has_electricity_bill'] !== undefined ? (editedData['has_electricity_bill'] ? 'Yes' : 'No') : (member.has_electricity_bill ? 'Yes' : 'No')}
                      onChange={(e) => handleEdit('has_electricity_bill', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.has_electricity_bill)
                  )}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">ID Proof</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['has_id_proof'] !== undefined ? (editedData['has_id_proof'] ? 'Yes' : 'No') : (member.has_id_proof ? 'Yes' : 'No')}
                      onChange={(e) => handleEdit('has_id_proof', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.has_id_proof)
                  )}
                </TableCell>
                <TableCell className="font-medium">Police Verification</TableCell>
                <TableCell>
                  {isEditing ? (
                    <select
                      value={editedData['has_police_verification'] !== undefined ? (editedData['has_police_verification'] ? 'Yes' : 'No') : (member.has_police_verification ? 'Yes' : 'No')}
                      onChange={(e) => handleEdit('has_police_verification', e.target.value === 'Yes')}
                      className="border rounded px-2 py-1"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  ) : (
                    renderYesNo(member.has_police_verification)
                  )}
                </TableCell>
              </TableRow>

              {isTenant && (
                <TableRow>
                  <TableCell className="font-medium">NOC</TableCell>
                  <TableCell>
                    {isEditing ? (
                      <select
                        value={editedData['has_noc'] !== undefined ? (editedData['has_noc'] ? 'Yes' : 'No') : (member.has_noc ? 'Yes' : 'No')}
                        onChange={(e) => handleEdit('has_noc', e.target.value === 'Yes')}
                        className="border rounded px-2 py-1"
                      >
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    ) : (
                      renderYesNo(member.has_noc)
                    )}
                  </TableCell>
                  <TableCell className="font-medium">Rent Agreement</TableCell>
                  <TableCell>
                    {isEditing ? (
                      <select
                        value={editedData['has_rent_agreement'] !== undefined ? (editedData['has_rent_agreement'] ? 'Yes' : 'No') : (member.has_rent_agreement ? 'Yes' : 'No')}
                        onChange={(e) => handleEdit('has_rent_agreement', e.target.value === 'Yes')}
                        className="border rounded px-2 py-1"
                      >
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    ) : (
                      renderYesNo(member.has_rent_agreement)
                    )}
                  </TableCell>
                </TableRow>
              )}

              {/* <TableRow>
                <TableCell className="font-medium">Registration Number</TableCell>
                <TableCell>
                  {renderRegNumber()}
                </TableCell>
              </TableRow> */}

              {member.remarks && (
                <TableRow>
                  <TableCell className="font-medium">Remarks</TableCell>
                  <TableCell colSpan={3}>{renderEditableCell('remarks', member.remarks)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          
          <DocumentVerificationPanel 
            societyMemberId={member.id} 
            isCommitteeMember={isCommitteeMember}
          />
        </div>

        {isCommitteeMember && (
          <DocumentRangeDialog
            isOpen={showRangeDialog}
            onClose={() => setShowRangeDialog(false)}
            societyId={member.society_id}
          />
        )}
        
        {isEditing && (
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default FlatInfoDialog;
