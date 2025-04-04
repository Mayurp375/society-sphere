
import React, { useState } from 'react';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Home,
  Users,
  ShieldCheck,
  FileText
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
import { UserRole } from '@/lib/types';

// Define family member type
type FamilyMember = {
  id: string;
  name: string;
  age: number;
  sex: string;
  relation: string;
};

// Mock data for family members
const mockFamilyMembers: FamilyMember[] = [
  { id: '1', name: 'Raj Kumar', age: 45, sex: 'Male', relation: 'Self' },
  { id: '2', name: 'Seema Kumar', age: 42, sex: 'Female', relation: 'Spouse' },
  { id: '3', name: 'Aditya Kumar', age: 15, sex: 'Male', relation: 'Son' },
  { id: '4', name: 'Aanya Kumar', age: 12, sex: 'Female', relation: 'Daughter' },
];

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
  const [activeTab, setActiveTab] = useState("flat-details");

  if (!member) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[80vw] max-h-[80vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle className="text-xl flex items-center gap-2">
            Member Details: {member.wing_building_no} {member.flat_number}
            <Badge variant={member.status === 'active' ? 'default' : 'secondary'} className={member.status === 'active' ? 'bg-green-500 hover:bg-green-600' : ''}>
              {member.status}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            View and manage details for {member.flat_owner_name}
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex h-[calc(80vh-140px)] overflow-hidden">
          {/* Left sidebar */}
          <div className="w-56 border-r bg-muted/20">
            {/* Make sure we use TabsList within Tabs */}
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
                  <Badge variant="outline" className="font-normal">
                    {mockFamilyMembers.length} members
                  </Badge>
                </div>
                
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead>Gender</TableHead>
                      <TableHead>Relation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockFamilyMembers.map((familyMember) => (
                      <TableRow key={familyMember.id}>
                        <TableCell>{familyMember.name}</TableCell>
                        <TableCell>{familyMember.age}</TableCell>
                        <TableCell>{familyMember.sex}</TableCell>
                        <TableCell>{familyMember.relation}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            
            {activeTab === "ownership" && (
              <div className="h-full mt-0">
                <h3 className="text-lg font-medium mb-4">Ownership Details</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Owner Name</p>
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
                  
                  {member.member_type === 'tenant' && (
                    <div className="pt-4 border-t">
                      <p className="text-sm font-medium text-muted-foreground">Tenant Name</p>
                      <p>{member.tenant_name || 'N/A'}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {activeTab === "roles" && (
              <div className="h-full mt-0">
                <h3 className="text-lg font-medium mb-4">Roles Management</h3>
                
                <div className="space-y-6">
                  <div className="p-4 border rounded-md">
                    <h4 className="text-md font-medium mb-4">Current Role</h4>
                    <Badge variant="outline">Regular Member</Badge>
                    
                    <div className="mt-4">
                      <h4 className="text-sm font-medium mb-2">Assign New Role</h4>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="flex items-center space-x-2">
                          <input 
                            type="radio" 
                            id="role-regular" 
                            name="role" 
                            className="h-4 w-4" 
                            defaultChecked 
                          />
                          <label htmlFor="role-regular" className="text-sm">Regular Member</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="radio" 
                            id="role-committee" 
                            name="role" 
                            className="h-4 w-4" 
                          />
                          <label htmlFor="role-committee" className="text-sm">Committee Member</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="radio" 
                            id="role-sct" 
                            name="role" 
                            className="h-4 w-4" 
                          />
                          <label htmlFor="role-sct" className="text-sm">SCT</label>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 border rounded-md">
                    <h4 className="text-md font-medium mb-2">Role History</h4>
                    <p className="text-sm text-muted-foreground">No previous roles found.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MemberDetailDialog;

