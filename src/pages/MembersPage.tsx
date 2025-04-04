
import { useState, useEffect } from 'react';
import { UserPlus, Info, X, Plus, Upload, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import PageLayout from '@/components/layout/PageLayout';
import MembersCsvTools from '@/components/members/MembersCsvTools';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from '@/components/ui/alert-dialog';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@radix-ui/react-tooltip';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import MemberForm from '@/components/members/MemberForm';

const MembersPage = () => {
  const [members, setMembers] = useState<any[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedSociety, setSelectedSociety] = useState<any>(null);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [currentMemberType, setCurrentMemberType] = useState<'owner' | 'tenant'>('owner');
  const { user } = useAuth();

  useEffect(() => {
    const fetchSociety = async () => {
      if (user?.societyId) {
        try {
          const { data, error } = await supabase
            .from('societies')
            .select('*')
            .eq('id', user.societyId)
            .single();

          if (error) {
            throw error;
          }

          setSelectedSociety(data);
        } catch (error: any) {
          console.error("Error fetching society:", error);
          toast.error(`Failed to fetch society: ${error.message}`);
        }
      }
    };

    fetchSociety();
  }, [user?.societyId]);

  const fetchMembers = async () => {
    if (selectedSociety) {
      try {
        const { data, error } = await supabase
          .from('society_members')
          .select('*')
          .eq('society_id', selectedSociety.id);

        if (error) {
          throw error;
        }

        setMembers(data || []);
      } catch (error: any) {
        console.error("Error fetching members:", error);
        toast.error(`Failed to fetch members: ${error.message}`);
      }
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [selectedSociety]);

  const handleOpenAddDialog = (memberType: 'owner' | 'tenant') => {
    setCurrentMemberType(memberType);
    setIsAddDialogOpen(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      if (!selectedSociety) {
        toast.error("Please select a society first.");
        return;
      }

      const memberData = {
        ...values,
        society_id: selectedSociety.id,
        user_id: user?.id || crypto.randomUUID(),
      };

      const { error } = await supabase
        .from('society_members')
        .insert(memberData);

      if (error) {
        throw error;
      }

      toast.success(`${values.member_type === 'tenant' ? 'Tenant' : 'Owner'} added successfully!`);
      setIsAddDialogOpen(false);
      fetchMembers();
    } catch (error: any) {
      console.error("Error adding member:", error);
      toast.error(`Failed to add member: ${error.message}`);
    }
  };

  const handleRowClick = (member: any) => {
    setSelectedMember(member);
    setIsDetailsDialogOpen(true);
  };

  return (
    <PageLayout title="Members" icon={<UserPlus className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium">Society Members</h3>
          <div className="flex items-center space-x-2">
            <MembersCsvTools 
              societyId={selectedSociety?.id || ''} 
              members={members}
              onImportComplete={fetchMembers}
              onAddMemberClick={() => setIsAddDialogOpen(true)}
            />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button disabled={!selectedSociety}>
                  <Upload className="h-4 w-4 mr-2" />
                  Add Bulk
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onClick={() => handleOpenAddDialog('tenant')}>
                  Add Tenant
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleOpenAddDialog('owner')}>
                  Add Owner
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button 
              onClick={() => setIsAddDialogOpen(true)} 
              disabled={!selectedSociety}
              variant="default"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Member
            </Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Flat Number</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Owner Name</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => (
              <TableRow 
                key={member.id}
                className="cursor-pointer hover:bg-gray-50"
                onClick={() => handleRowClick(member)}
              >
                <TableCell>{member.flat_number}</TableCell>
                <TableCell>{member.phone}</TableCell>
                <TableCell>{member.email}</TableCell>
                <TableCell>{member.flat_owner_name}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" onClick={(e) => {
                    e.stopPropagation();
                    handleRowClick(member);
                  }}>
                    <Info className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {isAddDialogOpen && currentMemberType === 'tenant' ? 'Add New Tenant' : 'Add New Member'}
              </DialogTitle>
              <DialogDescription>
                Fill in the details to add a new {currentMemberType === 'tenant' ? 'tenant' : 'member'} to the society.
              </DialogDescription>
            </DialogHeader>
            
            <MemberForm 
              onSubmit={handleSubmit} 
              memberType={currentMemberType} 
            />
          </DialogContent>
        </Dialog>

        <AlertDialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
          <AlertDialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex justify-between items-center">
                <span>Member Details</span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setIsDetailsDialogOpen(false)}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </AlertDialogTitle>
              <AlertDialogDescription>
                Detailed information about the selected member.
              </AlertDialogDescription>
            </AlertDialogHeader>
            
            {selectedMember && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="space-y-2">
                  <div>
                    <h4 className="text-sm font-medium text-gray-500">Flat Information</h4>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div>
                        <p className="text-xs text-gray-500">Flat Number</p>
                        <p className="text-sm font-medium">{selectedMember.flat_number}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Wing/Building</p>
                        <p className="text-sm font-medium">{selectedMember.wing_building_no || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Flat Type</p>
                        <p className="text-sm font-medium">{selectedMember.flat_type || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Area (sq ft)</p>
                        <p className="text-sm font-medium">{selectedMember.flat_area_sqft || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-500">Owner Information</h4>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div className="col-span-2">
                        <p className="text-xs text-gray-500">Owner Name</p>
                        <p className="text-sm font-medium">{selectedMember.flat_owner_name || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Phone</p>
                        <p className="text-sm font-medium">{selectedMember.phone}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Email</p>
                        <p className="text-sm font-medium">{selectedMember.email || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Owner Contact</p>
                        <p className="text-sm font-medium">{selectedMember.owner_contact || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div>
                    <h4 className="text-sm font-medium text-gray-500">Tenant Information</h4>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div className="col-span-2">
                        <p className="text-xs text-gray-500">Tenant Name</p>
                        <p className="text-sm font-medium">{selectedMember.tenant_name || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Tenant Contact</p>
                        <p className="text-sm font-medium">{selectedMember.tenant_contact || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Member Type</p>
                        <p className="text-sm font-medium capitalize">{selectedMember.member_type || 'Owner'}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-500">Additional Information</h4>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div>
                        <p className="text-xs text-gray-500">Has Pet</p>
                        <p className="text-sm font-medium">{selectedMember.has_pet ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Has Maid</p>
                        <p className="text-sm font-medium">{selectedMember.has_maid ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Share Certificate</p>
                        <p className="text-sm font-medium">{selectedMember.has_share_certificate ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Stilt Parking</p>
                        <p className="text-sm font-medium">{selectedMember.stilt ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Four Wheelers</p>
                        <p className="text-sm font-medium">{selectedMember.four_wheelers || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Two Wheelers</p>
                        <p className="text-sm font-medium">{selectedMember.two_wheelers || 0}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-500">Financial Information</h4>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div>
                        <p className="text-xs text-gray-500">Maintenance Charge</p>
                        <p className="text-sm font-medium">₹{selectedMember.maintenance_charge || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Parking Charges</p>
                        <p className="text-sm font-medium">₹{selectedMember.parking_charges || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Outstanding Amount</p>
                        <p className="text-sm font-medium">₹{selectedMember.outstanding || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Status</p>
                        <p className="text-sm font-medium capitalize">{selectedMember.status || 'Active'}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {selectedMember.remarks && (
                  <div className="col-span-1 md:col-span-2">
                    <h4 className="text-sm font-medium text-gray-500">Remarks</h4>
                    <p className="text-sm mt-1 border p-2 rounded-md">{selectedMember.remarks}</p>
                  </div>
                )}
              </div>
            )}
            
            <AlertDialogFooter className="mt-6">
              <Button 
                variant="outline" 
                onClick={() => setIsDetailsDialogOpen(false)}
              >
                Close
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </PageLayout>
  );
};

export default MembersPage;
