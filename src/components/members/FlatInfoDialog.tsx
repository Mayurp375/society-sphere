
import { SocietyMember } from '@/lib/database.types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatDate } from '@/lib/utils';

interface FlatInfoDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: SocietyMember | null;
}

const FlatInfoDialog = ({ isOpen, onClose, member }: FlatInfoDialogProps) => {
  if (!member) return null;

  const isTenant = member.member_type === 'tenant';

  const renderYesNo = (value: boolean | null | undefined) => {
    if (value === null || value === undefined) return 'No';
    return value ? 'Yes' : 'No';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Flat Information</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">
              {member.wing_building_no} {member.flat_number}
            </h3>
            <Badge variant={member.status === 'active' ? 'default' : 'outline'}>
              {member.status}
            </Badge>
          </div>

          <Table>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Society ID</TableCell>
                <TableCell>{member.society_id}</TableCell>
                <TableCell className="font-medium">Flat Number</TableCell>
                <TableCell>{member.flat_number}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Wing/Building</TableCell>
                <TableCell>{member.wing_building_no || 'N/A'}</TableCell>
                <TableCell className="font-medium">Flat Type</TableCell>
                <TableCell>{member.flat_type || 'N/A'}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Flat Area</TableCell>
                <TableCell>{member.flat_area_sqft ? `${member.flat_area_sqft} sqft` : 'N/A'}</TableCell>
                <TableCell className="font-medium">Member Type</TableCell>
                <TableCell className="capitalize">{member.member_type || 'Regular'}</TableCell>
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
                    <TableCell>{member.flat_owner_name || 'N/A'}</TableCell>
                    <TableCell className="font-medium">Owner Contact</TableCell>
                    <TableCell>{member.owner_contact || 'N/A'}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={4} className="pb-0">
                      <Separator className="my-2" />
                      <h4 className="font-semibold text-md">Tenant Information</h4>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Tenant Name</TableCell>
                    <TableCell>{member.tenant_name || 'N/A'}</TableCell>
                    <TableCell className="font-medium">Tenant Contact</TableCell>
                    <TableCell>{member.tenant_contact || 'N/A'}</TableCell>
                  </TableRow>
                </>
              ) : (
                <TableRow>
                  <TableCell className="font-medium">Owner Name</TableCell>
                  <TableCell>{member.flat_owner_name || 'N/A'}</TableCell>
                  <TableCell className="font-medium">Owner Contact</TableCell>
                  <TableCell>{member.owner_contact || 'N/A'}</TableCell>
                </TableRow>
              )}

              <TableRow>
                <TableCell className="font-medium">Email</TableCell>
                <TableCell>{member.email || 'N/A'}</TableCell>
                <TableCell className="font-medium">Phone</TableCell>
                <TableCell>{member.phone || 'N/A'}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">User ID</TableCell>
                <TableCell>{member.user_id || 'N/A'}</TableCell>
                <TableCell className="font-medium">Auth User ID</TableCell>
                <TableCell>{member.auth_user_id || 'N/A'}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Created At</TableCell>
                <TableCell>{member.created_at ? formatDate(member.created_at) : 'N/A'}</TableCell>
                <TableCell className="font-medium">Status</TableCell>
                <TableCell className="capitalize">{member.status || 'N/A'}</TableCell>
              </TableRow>

              <TableRow>
                <TableCell colSpan={4} className="pb-0">
                  <Separator className="my-2" />
                  <h4 className="font-semibold text-md">Financial Information</h4>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Maintenance Charge</TableCell>
                <TableCell>{member.maintenance_charge ? `₹${member.maintenance_charge}` : 'No'}</TableCell>
                <TableCell className="font-medium">Parking Charges</TableCell>
                <TableCell>{member.parking_charges ? `₹${member.parking_charges}` : 'No'}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Outstanding</TableCell>
                <TableCell>{member.outstanding ? `₹${member.outstanding}` : 'No'}</TableCell>
                <TableCell className="font-medium">Stilt Parking</TableCell>
                <TableCell>{renderYesNo(member.stilt)}</TableCell>
              </TableRow>

              <TableRow>
                <TableCell colSpan={4} className="pb-0">
                  <Separator className="my-2" />
                  <h4 className="font-semibold text-md">Vehicle Information</h4>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Four Wheelers</TableCell>
                <TableCell>{member.four_wheelers || '0'}</TableCell>
                <TableCell className="font-medium">Two Wheelers</TableCell>
                <TableCell>{member.two_wheelers || '0'}</TableCell>
              </TableRow>

              <TableRow>
                <TableCell colSpan={4} className="pb-0">
                  <Separator className="my-2" />
                  <h4 className="font-semibold text-md">Household Information</h4>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Has Pet</TableCell>
                <TableCell>{renderYesNo(member.has_pet)}</TableCell>
                <TableCell className="font-medium">Has Maid</TableCell>
                <TableCell>{renderYesNo(member.has_maid)}</TableCell>
              </TableRow>

              <TableRow>
                <TableCell colSpan={4} className="pb-0">
                  <Separator className="my-2" />
                  <h4 className="font-semibold text-md">Document Information</h4>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Share Certificate</TableCell>
                <TableCell>{renderYesNo(member.has_share_certificate)}</TableCell>
                <TableCell className="font-medium">Property Tax</TableCell>
                <TableCell>{renderYesNo(member.has_property_tax)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Maintenance Receipt</TableCell>
                <TableCell>{renderYesNo(member.has_maintenance_receipt)}</TableCell>
                <TableCell className="font-medium">Electricity Bill</TableCell>
                <TableCell>{renderYesNo(member.has_electricity_bill)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">ID Proof</TableCell>
                <TableCell>{renderYesNo(member.has_id_proof)}</TableCell>
                <TableCell className="font-medium">Police Verification</TableCell>
                <TableCell>{renderYesNo(member.has_police_verification)}</TableCell>
              </TableRow>

              {isTenant && (
                <TableRow>
                  <TableCell className="font-medium">NOC</TableCell>
                  <TableCell>{renderYesNo(member.has_noc)}</TableCell>
                  <TableCell className="font-medium">Rent Agreement</TableCell>
                  <TableCell>{renderYesNo(member.has_rent_agreement)}</TableCell>
                </TableRow>
              )}

              {member.remarks && (
                <TableRow>
                  <TableCell className="font-medium">Remarks</TableCell>
                  <TableCell colSpan={3}>{member.remarks}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FlatInfoDialog;
