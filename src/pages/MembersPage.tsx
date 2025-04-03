
import { useState, useEffect } from 'react';
import { UserPlus, Info, X } from 'lucide-react';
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
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

const MembersPage = () => {
  const [members, setMembers] = useState<any[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedSociety, setSelectedSociety] = useState<any>(null);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const { user } = useAuth();

  const formSchema = z.object({
    flat_number: z.string().min(1, {
      message: "Flat number is required."
    }),
    phone: z.string().min(1, {
      message: "Phone number is required."
    }),
    email: z.string().email("Invalid email format").optional(),
    flat_owner_name: z.string().optional(),
    wing_building_no: z.string().optional(),
    flat_type: z.string().optional(),
    flat_area_sqft: z.number().optional(),
    four_wheelers: z.number().optional(),
    has_maid: z.boolean().optional(),
    has_pet: z.boolean().optional(),
    has_share_certificate: z.boolean().optional(),
    member_type: z.string().optional(),
    owner_contact: z.string().optional(),
    tenant_contact: z.string().optional(),
    tenant_name: z.string().optional(),
    two_wheelers: z.number().optional(),
    stilt: z.boolean().optional(),
    remarks: z.string().optional(),
    status: z.string().optional()
  });

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      flat_number: "",
      phone: "",
      email: "",
      flat_owner_name: "",
      wing_building_no: "",
      flat_type: "",
      flat_area_sqft: 0,
      four_wheelers: 0,
      has_maid: false,
      has_pet: false,
      has_share_certificate: false,
      member_type: "",
      owner_contact: "",
      tenant_contact: "",
      tenant_name: "",
      two_wheelers: 0,
      stilt: false,
      remarks: "",
      status: "active"
    },
  });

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

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      if (!selectedSociety) {
        toast.error("Please select a society first.");
        return;
      }

      const memberData = {
        flat_number: values.flat_number,
        phone: values.phone,
        society_id: selectedSociety.id,
        user_id: user?.id || crypto.randomUUID(),
        email: values.email,
        flat_owner_name: values.flat_owner_name,
        wing_building_no: values.wing_building_no,
        flat_type: values.flat_type,
        flat_area_sqft: values.flat_area_sqft,
        four_wheelers: values.four_wheelers,
        has_maid: values.has_maid,
        has_pet: values.has_pet,
        has_share_certificate: values.has_share_certificate,
        member_type: values.member_type || 'owner',
        owner_contact: values.owner_contact,
        tenant_contact: values.tenant_contact,
        tenant_name: values.tenant_name,
        two_wheelers: values.two_wheelers,
        stilt: values.stilt,
        remarks: values.remarks,
        status: values.status || 'active'
      };

      const { error } = await supabase
        .from('society_members')
        .insert(memberData);

      if (error) {
        throw error;
      }

      toast.success("Member added successfully!");
      setIsAddDialogOpen(false);
      form.reset();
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
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
          <h3 className="font-medium">Society Members</h3>
          <div className="flex flex-wrap items-center gap-2">
            <MembersCsvTools 
              societyId={selectedSociety?.id || ''} 
              members={members}
              onImportComplete={fetchMembers} 
            />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    onClick={() => setIsAddDialogOpen(true)} 
                    disabled={!selectedSociety}
                    aria-label="Add new member"
                    className="h-10 px-4 gap-2"
                  >
                    <UserPlus className="h-4 w-4" />
                    Add Member
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p>Add a new society member</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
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
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Member</DialogTitle>
              <DialogDescription>
                Add a new member to the society.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="flat_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Flat Number</FormLabel>
                      <FormControl>
                        <Input placeholder="A-101" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input placeholder="9876543210" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="member@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="flat_owner_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Owner Name (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={!selectedSociety}>
                    Add Member
                  </Button>
                </DialogFooter>
              </form>
            </Form>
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
