import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase, getSocietyMembersTable } from '@/integrations/supabase/client';
import { SocietyMember } from '@/lib/database.types';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  Download,
  FilePlus,
  Plus,
  Search,
  Trash,
  Edit,
} from 'lucide-react';
import Papa from 'papaparse';
import PageLayout from '@/components/layout/PageLayout';

const memberFormSchema = z.object({
  name: z.string().min(2, { message: "Name is required" }),
  flat_number: z.string().min(1, { message: "Flat number is required" }),
  wing_building_no: z.string().optional(),
  phone: z.string().min(10, { message: "Valid phone number is required" }),
  email: z.string().email({ message: "Valid email is required" }).optional().nullable(),
  flat_type: z.string().optional(),
  flat_area_sqft: z.number().min(0).optional(),
  occupancy_status: z.enum(['self_occupied', 'let_out']),
  tenant_name: z.string().optional().nullable(),
  flat_owner_name: z.string().optional().nullable(),
  owner_contact: z.string().optional().nullable(),
  tenant_contact: z.string().optional().nullable(),
  member_type: z.string().default('owner'),
  status: z.string().default('active'),
  has_share_certificate: z.boolean().default(false),
  has_maid: z.boolean().default(false),
  has_pet: z.boolean().default(false),
  stilt: z.boolean().default(false),
  four_wheelers: z.number().min(0).default(0),
  two_wheelers: z.number().min(0).default(0),
  remarks: z.string().optional().nullable(),
  has_rent_agreement: z.boolean().default(false),
  has_noc: z.boolean().default(false),
  has_police_verification: z.boolean().default(false),
  has_electricity_bill: z.boolean().default(false),
  has_property_tax: z.boolean().default(false),
  has_maintenance_receipt: z.boolean().default(false),
  has_id_proof: z.boolean().default(false),
});

const MembersPage = () => {
  const { user } = useAuth();
  const [societyMembers, setSocietyMembers] = useState<SocietyMember[]>([]);
  const [currentSociety, setCurrentSociety] = useState<any | null>(null);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [displayedMembers, setDisplayedMembers] = useState<SocietyMember[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<SocietyMember | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [memberToEdit, setMemberToEdit] = useState<SocietyMember | null>(null);

  const form = useForm<z.infer<typeof memberFormSchema>>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: {
      name: '',
      flat_number: '',
      wing_building_no: '',
      phone: '',
      email: '',
      flat_type: '',
      flat_area_sqft: 0,
      occupancy_status: 'self_occupied',
      tenant_name: '',
      flat_owner_name: '',
      owner_contact: '',
      tenant_contact: '',
      member_type: 'owner',
      status: 'active',
      has_share_certificate: false,
      has_maid: false,
      has_pet: false,
      stilt: false,
      four_wheelers: 0,
      two_wheelers: 0,
      remarks: '',
      has_rent_agreement: false,
      has_noc: false,
      has_police_verification: false,
      has_electricity_bill: false,
      has_property_tax: false,
      has_maintenance_receipt: false,
      has_id_proof: false,
    },
  });

  useEffect(() => {
    const fetchSociety = async () => {
      if (user) {
        try {
          const { data: societyData, error: societyError } = await supabase
            .from('societies')
            .select('*')
            .eq('manager_id', user.id)
            .single();
          
          if (societyError) {
            console.error('Error fetching society:', societyError);
            toast.error('Failed to load society details.');
            return;
          }
          
          setCurrentSociety(societyData);
          
          const { data: membersData, error: membersError } = await getSocietyMembersTable()
            .select('*')
            .eq('society_id', societyData.id);
          
          if (membersError) {
            console.error('Error fetching society members:', membersError);
            toast.error('Failed to load society members.');
            return;
          }
          
          setSocietyMembers(membersData || []);
        } catch (error: any) {
          console.error('Error fetching data:', error);
          toast.error(error.message || 'Failed to load data.');
        }
      }
    };
    
    fetchSociety();
  }, [user]);

  useEffect(() => {
    const filteredMembers = societyMembers.filter(member => {
      const query = searchQuery.toLowerCase();
      return (
        member.flat_number.toLowerCase().includes(query) ||
        member.phone.toLowerCase().includes(query) ||
        (member.email && member.email.toLowerCase().includes(query)) ||
        (member.name && member.name.toLowerCase().includes(query))
      );
    });
    setDisplayedMembers(filteredMembers);
  }, [societyMembers, searchQuery]);

  const handleAddMember = async (values: z.infer<typeof memberFormSchema>) => {
    try {
      setIsSubmitting(true);
      
      const memberInsert = {
        society_id: currentSociety?.id,
        user_id: user?.id,
        flat_number: values.flat_number,
        phone: values.phone,
        email: values.email || null,
        flat_type: values.flat_type || null,
        flat_area_sqft: values.flat_area_sqft || 0,
        wing_building_no: values.wing_building_no || null,
        occupancy_status: values.occupancy_status,
        flat_owner_name: values.occupancy_status === 'self_occupied' ? values.name : values.flat_owner_name,
        tenant_name: values.occupancy_status === 'let_out' ? values.tenant_name : null,
        owner_contact: values.owner_contact || null,
        tenant_contact: values.tenant_contact || null,
        member_type: values.member_type,
        status: values.status,
        has_share_certificate: values.has_share_certificate,
        has_maid: values.has_maid,
        has_pet: values.has_pet,
        stilt: values.stilt,
        four_wheelers: values.four_wheelers,
        two_wheelers: values.two_wheelers,
        remarks: values.remarks || null,
        has_rent_agreement: values.has_rent_agreement,
        has_noc: values.has_noc,
        has_police_verification: values.has_police_verification,
        has_electricity_bill: values.has_electricity_bill,
        has_property_tax: values.has_property_tax,
        has_maintenance_receipt: values.has_maintenance_receipt,
        has_id_proof: values.has_id_proof,
        name: values.name,
      };
      
      const { data, error } = await getSocietyMembersTable().insert([memberInsert]).select();
      
      if (error) {
        console.error('Error adding member:', error);
        toast.error(error.message || 'Failed to add member.');
        return;
      }
      
      setSocietyMembers(prev => [...prev, data[0]]);
      setIsAddMemberOpen(false);
      toast.success('Member added successfully!');
      form.reset();
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(error.message || 'Failed to add member.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleExportCSV = () => {
    try {
      const csvData = displayedMembers.map(member => ({
        'Flat Number': member.flat_number,
        'Wing/Building': member.wing_building_no || '',
        'Flat Type': member.flat_type || '',
        'Flat Area (sq.ft)': member.flat_area_sqft || 0,
        'Occupancy Status': member.occupancy_status || 'self_occupied',
        'Owner Name': member.flat_owner_name || '',
        'Owner Contact': member.owner_contact || '',
        'Tenant Name': member.tenant_name || '',
        'Tenant Contact': member.tenant_contact || '',
        'Phone': member.phone,
        'Email': member.email || '',
        'Member Type': member.member_type || 'Regular Member', // Updated default value
        'Status': member.status,
        'Has Share Certificate': member.has_share_certificate ? 'Yes' : 'No',
        'Has Maid': member.has_maid ? 'Yes' : 'No',
        'Has Pet': member.has_pet ? 'Yes' : 'No',
        'Stilt': member.stilt ? 'Yes' : 'No',
        'Four Wheelers': member.four_wheelers || 0,
        'Two Wheelers': member.two_wheelers || 0,
        'Has Rent Agreement': member.has_rent_agreement ? 'Yes' : 'No',
        'Has NOC': member.has_noc ? 'Yes' : 'No',
        'Has Police Verification': member.has_police_verification ? 'Yes' : 'No',
        'Has Electricity Bill': member.has_electricity_bill ? 'Yes' : 'No',
        'Has Property Tax': member.has_property_tax ? 'Yes' : 'No',
        'Has Maintenance Receipt': member.has_maintenance_receipt ? 'Yes' : 'No',
        'Has ID Proof': member.has_id_proof ? 'Yes' : 'No',
        'Remarks': member.remarks || ''
      }));
      
      const csv = Papa.unparse(csvData);
      
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'society_members.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error: any) {
      console.error('Error exporting CSV:', error);
      toast.error(error.message || 'Failed to export CSV.');
    }
  };

  const handleImportCSV = async () => {
    if (!selectedFile) {
      toast.error('Please select a file to import.');
      return;
    }
    
    const reader = new FileReader();
    
    reader.onload = async (event: any) => {
      const csvData = event.target.result;
      
      Papa.parse(csvData, {
        header: true,
        complete: async (results: any) => {
          try {
            const processedData = await Promise.all(results.data.map(async (row: any) => {
              return {
                society_id: currentSociety?.id,
                user_id: user?.id,
                flat_number: row['Flat Number'] || '',
                wing_building_no: row['Wing/Building'] || null,
                flat_type: row['Flat Type'] || null,
                flat_area_sqft: parseFloat(row['Flat Area (sq.ft)']) || 0,
                occupancy_status: (row['Occupancy Status'] || 'self_occupied') as 'self_occupied' | 'let_out',
                flat_owner_name: row['Owner Name'] || null,
                owner_contact: row['Owner Contact'] || null,
                tenant_name: row['Tenant Name'] || null,
                tenant_contact: row['Tenant Contact'] || null,
                phone: row['Phone'] || '',
                email: row['Email'] || null,
                member_type: row['Member Type'] || 'owner',
                status: row['Status'] || 'active',
                has_share_certificate: row['Has Share Certificate']?.toLowerCase() === 'yes',
                has_maid: row['Has Maid']?.toLowerCase() === 'yes',
                has_pet: row['Has Pet']?.toLowerCase() === 'yes',
                stilt: row['Stilt']?.toLowerCase() === 'yes',
                four_wheelers: parseInt(row['Four Wheelers'] || '0'),
                two_wheelers: parseInt(row['Two Wheelers'] || '0'),
                has_rent_agreement: row['Has Rent Agreement']?.toLowerCase() === 'yes',
                has_noc: row['Has NOC']?.toLowerCase() === 'yes',
                has_police_verification: row['Has Police Verification']?.toLowerCase() === 'yes',
                has_electricity_bill: row['Has Electricity Bill']?.toLowerCase() === 'yes',
                has_property_tax: row['Has Property Tax']?.toLowerCase() === 'yes',
                has_maintenance_receipt: row['Has Maintenance Receipt']?.toLowerCase() === 'yes',
                has_id_proof: row['Has ID Proof']?.toLowerCase() === 'yes',
                remarks: row['Remarks'] || null,
                name: row['Name'] || row['Owner Name'] || null
              };
            }));
            
            const BATCH_SIZE = 50;
            for (let i = 0; i < processedData.length; i += BATCH_SIZE) {
              const batch = processedData.slice(i, i + BATCH_SIZE);
              
              const { error } = await getSocietyMembersTable()
                .insert(batch);
              
              if (error) {
                console.error('Error importing members:', error);
                toast.error(error.message || 'Failed to import members.');
                return;
              }
            }
            
            toast.success('Members imported successfully!');
            setIsImportDialogOpen(false);
            setSelectedFile(null);
            
            const { data: updatedMembers, error: refreshError } = await getSocietyMembersTable()
              .select('*')
              .eq('society_id', currentSociety?.id);
            
            if (refreshError) {
              console.error('Error refreshing members:', refreshError);
              toast.error('Failed to refresh member list.');
              return;
            }
            
            setSocietyMembers(updatedMembers || []);
          } catch (error: any) {
            console.error('Error processing CSV data:', error);
            toast.error(error.message || 'Failed to process CSV data.');
          }
        },
      });
    };
    
    reader.readAsText(selectedFile);
  };

  const handleDeleteMember = (member: SocietyMember) => {
    setMemberToDelete(member);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteMember = async () => {
    if (!memberToDelete) return;
    
    try {
      setIsSubmitting(true);
      
      const { error } = await getSocietyMembersTable()
        .delete()
        .eq('id', memberToDelete.id);
      
      if (error) {
        console.error('Error deleting member:', error);
        toast.error(error.message || 'Failed to delete member.');
        return;
      }
      
      setSocietyMembers(prev => prev.filter(m => m.id !== memberToDelete.id));
      setIsDeleteDialogOpen(false);
      toast.success('Member deleted successfully!');
    } catch (error: any) {
      console.error('Error deleting member:', error);
      toast.error(error.message || 'Failed to delete member.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditMember = (member: SocietyMember) => {
    setMemberToEdit(member);
    form.reset({
      name: member.name || '',
      flat_number: member.flat_number,
      wing_building_no: member.wing_building_no || '',
      phone: member.phone,
      email: member.email || '',
      flat_type: member.flat_type || '',
      flat_area_sqft: member.flat_area_sqft || 0,
      occupancy_status: member.occupancy_status || 'self_occupied',
      tenant_name: member.tenant_name || '',
      flat_owner_name: member.flat_owner_name || '',
      owner_contact: member.owner_contact || '',
      tenant_contact: member.tenant_contact || '',
      member_type: member.member_type || 'owner',
      status: member.status,
      has_share_certificate: member.has_share_certificate || false,
      has_maid: member.has_maid || false,
      has_pet: member.has_pet || false,
      stilt: member.stilt || false,
      four_wheelers: member.four_wheelers || 0,
      two_wheelers: member.two_wheelers || 0,
      remarks: member.remarks || '',
      has_rent_agreement: member.has_rent_agreement || false,
      has_noc: member.has_noc || false,
      has_police_verification: member.has_police_verification || false,
      has_electricity_bill: member.has_electricity_bill || false,
      has_property_tax: member.has_property_tax || false,
      has_maintenance_receipt: member.has_maintenance_receipt || false,
      has_id_proof: member.has_id_proof || false,
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateMember = async (values: z.infer<typeof memberFormSchema>) => {
    if (!memberToEdit) return;
    
    try {
      setIsSubmitting(true);
      
      const memberUpdate = {
        flat_number: values.flat_number,
        phone: values.phone,
        email: values.email || null,
        flat_type: values.flat_type || null,
        flat_area_sqft: values.flat_area_sqft || 0,
        wing_building_no: values.wing_building_no || null,
        occupancy_status: values.occupancy_status,
        flat_owner_name: values.occupancy_status === 'self_occupied' ? values.name : values.flat_owner_name,
        tenant_name: values.occupancy_status === 'let_out' ? values.tenant_name : null,
        owner_contact: values.owner_contact || null,
        tenant_contact: values.tenant_contact || null,
        member_type: values.member_type,
        status: values.status,
        has_share_certificate: values.has_share_certificate,
        has_maid: values.has_maid,
        has_pet: values.has_pet,
        stilt: values.stilt,
        four_wheelers: values.four_wheelers,
        two_wheelers: values.two_wheelers,
        remarks: values.remarks || null,
        has_rent_agreement: values.has_rent_agreement,
        has_noc: values.has_noc,
        has_police_verification: values.has_police_verification,
        has_electricity_bill: values.has_electricity_bill,
        has_property_tax: values.has_property_tax,
        has_maintenance_receipt: values.has_maintenance_receipt,
        has_id_proof: values.has_id_proof,
        name: values.name,
      };
      
      const { data, error } = await getSocietyMembersTable()
        .update(memberUpdate)
        .eq('id', memberToEdit.id)
        .select();
      
      if (error) {
        console.error('Error updating member:', error);
        toast.error(error.message || 'Failed to update member.');
        return;
      }
      
      setSocietyMembers(prev => prev.map(m => (m.id === memberToEdit.id ? data[0] : m)));
      setIsEditDialogOpen(false);
      toast.success('Member updated successfully!');
    } catch (error: any) {
      console.error('Error updating member:', error);
      toast.error(error.message || 'Failed to update member.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageLayout title="Society Members" icon={<Plus className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex space-x-2">
            <Button onClick={() => setIsImportDialogOpen(true)}>
              <FilePlus className="h-4 w-4 mr-2" />
              Import CSV
            </Button>
            <Button onClick={handleExportCSV}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button onClick={() => setIsAddMemberOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Member
            </Button>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Member Directory</h3>
          {displayedMembers.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No members found in this society. Add a member to get started.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Name</th>
                    <th className="text-left py-2 font-medium">Flat Number</th>
                    <th className="text-left py-2 font-medium">Phone</th>
                    <th className="text-left py-2 font-medium">Email</th>
                    <th className="text-left py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedMembers.map((member) => (
                    <tr key={member.id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-3">{member.name}</td>
                      <td className="py-3">{member.flat_number}</td>
                      <td className="py-3">{member.phone}</td>
                      <td className="py-3">{member.email || 'N/A'}</td>
                      <td className="py-3">
                        <div className="flex space-x-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEditMember(member)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => handleDeleteMember(member)}>
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Dialog open={isAddMemberOpen} onOpenChange={setIsAddMemberOpen}>
          <DialogContent className="max-w-2xl overflow-y-auto max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Add New Member</DialogTitle>
              <DialogDescription>
                Add a new resident to {currentSociety?.name || 'this society'}.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddMember)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Member name" />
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
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Phone number" />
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
                          <Input {...field} placeholder="Email address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="flat_number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Flat Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Flat number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="wing_building_no"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Wing/Building (Optional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Wing or building number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="flat_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Flat Type (Optional)</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select flat type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="1BHK">1 BHK</SelectItem>
                            <SelectItem value="2BHK">2 BHK</SelectItem>
                            <SelectItem value="3BHK">3 BHK</SelectItem>
                            <SelectItem value="4BHK">4 BHK</SelectItem>
                            <SelectItem value="5BHK">5 BHK</SelectItem>
                            <SelectItem value="Duplex">Duplex</SelectItem>
                            <SelectItem value="Penthouse">Penthouse</SelectItem>
                            <SelectItem value="Studio">Studio</SelectItem>
                            <SelectItem value="Commercial">Commercial</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="flat_area_sqft"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Flat Area (sq.ft)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} 
                            placeholder="Flat area in square feet" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="occupancy_status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Occupancy Status</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select occupancy status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="self_occupied">Self Occupied</SelectItem>
                            <SelectItem value="let_out">Let Out</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {form.watch('occupancy_status') === 'let_out' && (
                    <>
                      <FormField
                        control={form.control}
                        name="flat_owner_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Owner Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Owner's name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="owner_contact"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Owner Contact (Optional)</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Owner's contact" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="tenant_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tenant Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Tenant's name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="tenant_contact"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tenant Contact (Optional)</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Tenant's contact" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </>
                  )}

                  <FormField
                    control={form.control}
                    name="member_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Member Type</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select member type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="SCT">SCT</SelectItem>
                            <SelectItem value="Committee">Committee</SelectItem>
                            <SelectItem value="Regular Member">Regular Member</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_share_certificate"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Has Share Certificate
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_maid"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Has Maid
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_pet"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Has Pet
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="stilt"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Stilt Parking
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="four_wheelers"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Four Wheelers</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)} 
                            placeholder="Number of four wheelers" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="two_wheelers"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Two Wheelers</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)} 
                            placeholder="Number of two wheelers" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {form.watch('occupancy_status') === 'let_out' && (
                    <>
                      <div className="col-span-2">
                        <h3 className="font-medium mb-2">Document Verification</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="has_rent_agreement"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Rent Agreement
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_noc"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    NOC
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_police_verification"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Police Verification
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_electricity_bill"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Electricity Bill
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_property_tax"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Property Tax
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_maintenance_receipt"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Maintenance Receipt
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_id_proof"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    ID Proof
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    </>
                  )}
                  
                  <FormField
                    control={form.control}
                    name="remarks"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Remarks (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            {...field} 
                            placeholder="Any additional notes about this member" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsAddMemberOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Adding...' : 'Add Member'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Import Members from CSV</DialogTitle>
              <DialogDescription>
                Upload a CSV file with member data to import.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <Input 
                type="file" 
                accept=".csv" 
                onChange={handleFileSelect} 
                className="cursor-pointer" 
              />
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsImportDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleImportCSV} disabled={!selectedFile || isSubmitting}>
                  {isSubmitting ? 'Importing...' : 'Import Members'}
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Deletion</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this member? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={confirmDeleteMember} 
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Deleting...' : 'Delete Member'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-2xl overflow-y-auto max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Edit Member</DialogTitle>
              <DialogDescription>
                Update member information.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleUpdateMember)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Member name" />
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
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Phone number" />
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
                          <Input {...field} placeholder="Email address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="flat_number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Flat Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Flat number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="wing_building_no"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Wing/Building (Optional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Wing or building number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="flat_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Flat Type (Optional)</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select flat type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="1BHK">1 BHK</SelectItem>
                            <SelectItem value="2BHK">2 BHK</SelectItem>
                            <SelectItem value="3BHK">3 BHK</SelectItem>
                            <SelectItem value="4BHK">4 BHK</SelectItem>
                            <SelectItem value="5BHK">5 BHK</SelectItem>
                            <SelectItem value="Duplex">Duplex</SelectItem>
                            <SelectItem value="Penthouse">Penthouse</SelectItem>
                            <SelectItem value="Studio">Studio</SelectItem>
                            <SelectItem value="Commercial">Commercial</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="flat_area_sqft"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Flat Area (sq.ft)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} 
                            placeholder="Flat area in square feet" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="occupancy_status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Occupancy Status</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select occupancy status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="self_occupied">Self Occupied</SelectItem>
                            <SelectItem value="let_out">Let Out</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {form.watch('occupancy_status') === 'let_out' && (
                    <>
                      <FormField
                        control={form.control}
                        name="flat_owner_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Owner Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Owner's name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="owner_contact"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Owner Contact (Optional)</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Owner's contact" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="tenant_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tenant Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Tenant's name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="tenant_contact"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tenant Contact (Optional)</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Tenant's contact" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </>
                  )}

                  <FormField
                    control={form.control}
                    name="member_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Member Type</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select member type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="SCT">SCT</SelectItem>
                            <SelectItem value="Committee">Committee</SelectItem>
                            <SelectItem value="Regular Member">Regular Member</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_share_certificate"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Has Share Certificate
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_maid"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Has Maid
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="has_pet"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Has Pet
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="stilt"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Stilt Parking
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="four_wheelers"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Four Wheelers</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)} 
                            placeholder="Number of four wheelers" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="two_wheelers"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Two Wheelers</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)} 
                            placeholder="Number of two wheelers" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {form.watch('occupancy_status') === 'let_out' && (
                    <>
                      <div className="col-span-2">
                        <h3 className="font-medium mb-2">Document Verification</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="has_rent_agreement"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Rent Agreement
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_noc"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    NOC
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_police_verification"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Police Verification
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_electricity_bill"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Electricity Bill
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_property_tax"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Property Tax
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_maintenance_receipt"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    Maintenance Receipt
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="has_id_proof"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    ID Proof
                                  </FormLabel>
                                </div>
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    </>
                  )}
                  
                  <FormField
                    control={form.control}
                    name="remarks"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Remarks (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            {...field} 
                            placeholder="Any additional notes about this member" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Updating...' : 'Update Member'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </PageLayout>
  );
};

export default MembersPage;
