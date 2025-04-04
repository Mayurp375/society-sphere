
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, Upload, Download, MoreHorizontal, Search, 
  ChevronDown, CheckCircle2, XCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Form,
  FormControl,
  FormDescription,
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
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { SocietyMember } from '@/lib/database.types';
import CsvImporter from '@/components/data/CsvImporter';
import CsvExporter from '@/components/data/CsvExporter';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Checkbox } from '@/components/ui/checkbox';
import { UserRole } from '@/lib/types';

// Define the form schema for society members
const memberFormSchema = z.object({
  member_type: z.enum(['owner', 'tenant']),
  flat_owner_name: z.string().min(2, 'Name must be at least 2 characters'),
  wing_building_no: z.string().min(1, 'Wing/Building is required'),
  flat_number: z.string().min(1, 'Flat number is required'),
  flat_type: z.string().optional(),
  phone: z.string().min(10, 'Please enter a valid phone number'),
  email: z.string().email('Please enter a valid email').optional().or(z.literal('')),
  owner_contact: z.string().optional().or(z.literal('')),
  four_wheelers: z.coerce.number().min(0).default(0),
  two_wheelers: z.coerce.number().min(0).default(0),
  stilt: z.boolean().default(false),
  parking_charges: z.coerce.number().min(0).default(0),
  maintenance_charge: z.coerce.number().min(0).default(0),
  outstanding: z.coerce.number().min(0).default(0),
  has_maid: z.boolean().default(false),
  has_pet: z.boolean().default(false),
  has_share_certificate: z.boolean().default(false),
  remarks: z.string().optional().or(z.literal('')),
  society_id: z.string(),
  // Tenant specific fields
  tenant_name: z.string().optional(),
  tenant_contact: z.string().optional(),
  has_rent_agreement: z.boolean().optional(),
  has_police_verification: z.boolean().optional(),
  has_noc: z.boolean().optional(),
  has_id_proof: z.boolean().optional(),
  has_electricity_bill: z.boolean().optional(),
  has_property_tax: z.boolean().optional(),
  has_maintenance_receipt: z.boolean().optional(),
});

type MemberFormValues = z.infer<typeof memberFormSchema>;

// Define exportable member type
type ExportableMember = {
  flat_number: string;
  wing_building_no: string;
  phone: string;
  email: string;
  flat_owner_name: string;
  tenant_name: string | undefined;
  owner_contact: string;
  tenant_contact: string | undefined;
  flat_type: string;
  flat_area_sqft: number;
  four_wheelers: number;
  two_wheelers: number;
  has_maid: boolean;
  has_pet: boolean;
  has_share_certificate: boolean;
  stilt: boolean;
  remarks: string;
  maintenance_charge: number;
  parking_charges: number;
  outstanding: number;
  status: string;
  member_type: string;
  // Tenant specific fields
  has_rent_agreement?: boolean;
  has_police_verification?: boolean;
  has_noc?: boolean;
  has_id_proof?: boolean;
  has_electricity_bill?: boolean;
  has_property_tax?: boolean;
  has_maintenance_receipt?: boolean;
};

const MemberPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [importType, setImportType] = useState<'owner' | 'tenant'>('owner');
  const [selectedSociety, setSelectedSociety] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Form setup
  const form = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: {
      member_type: 'owner',
      flat_owner_name: '',
      wing_building_no: '',
      flat_number: '',
      flat_type: '',
      phone: '',
      email: '',
      owner_contact: '',
      four_wheelers: 0,
      two_wheelers: 0,
      stilt: false,
      parking_charges: 0,
      maintenance_charge: 0,
      outstanding: 0,
      has_maid: false,
      has_pet: false,
      has_share_certificate: false,
      remarks: '',
      society_id: '',
      // Tenant specific fields with defaults
      tenant_name: '',
      tenant_contact: '',
      has_rent_agreement: false,
      has_police_verification: false,
      has_noc: false,
      has_id_proof: false,
      has_electricity_bill: false,
      has_property_tax: false,
      has_maintenance_receipt: false,
    }
  });

  const memberType = form.watch('member_type');

  // Fetch user info to get branch_id
  const { data: userData } = useQuery({
    queryKey: ['user-info'],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('auth_users')
        .select('*')
        .eq('id', user.id)
        .single();
        
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  // Fetch societies data filtered by branch if admin
  const { data: societies, isLoading: loadingSocieties } = useQuery({
    queryKey: ['societies', userData?.branch_id],
    queryFn: async () => {
      let query = supabase.from('societies').select('*');
      
      // Filter societies by branch if user is admin
      if (userData?.role === UserRole.ADMIN && userData?.branch_id) {
        query = query.eq('branch_id', userData.branch_id);
      }
      
      const { data, error } = await query.order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!userData
  });

  // Fetch members data for the selected society
  const { data: members, isLoading: loadingMembers } = useQuery({
    queryKey: ['members', selectedSociety],
    queryFn: async () => {
      if (!selectedSociety) return [];

      const { data, error } = await supabase
        .from('society_members')
        .select('*')
        .eq('society_id', selectedSociety)
        .order('flat_number');

      if (error) throw error;
      return data;
    },
    enabled: !!selectedSociety,
  });

  // Filter members based on search query
  const filteredMembers = members?.filter(member => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      member.flat_number?.toLowerCase().includes(query) ||
      member.flat_owner_name?.toLowerCase().includes(query) ||
      member.tenant_name?.toLowerCase().includes(query) ||
      member.phone?.toLowerCase().includes(query) ||
      member.email?.toLowerCase().includes(query) ||
      member.wing_building_no?.toLowerCase().includes(query)
    );
  });

  // Add member mutation
  const addMemberMutation = useMutation({
    mutationFn: async (values: MemberFormValues) => {
      // Generate a random user ID for the member
      const user_id = crypto.randomUUID();
      
      const memberData = {
        ...values,
        user_id,
        status: 'active',
        flat_number: values.flat_number // Ensure flat_number is required
      };
      
      const { data, error } = await supabase
        .from('society_members')
        .insert(memberData)
        .select();
      
      if (error) throw error;
      return data[0];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members', selectedSociety] });
      toast.success('Member added successfully');
      setIsAddOpen(false);
      form.reset();
    },
    onError: (error) => {
      console.error('Error adding member:', error);
      toast.error('Failed to add member. Please try again.');
    }
  });

  // Handle form submission
  const onSubmit = (values: MemberFormValues) => {
    if (!selectedSociety) {
      toast.error('Please select a society first');
      return;
    }
    
    addMemberMutation.mutate({
      ...values,
      society_id: selectedSociety
    });
  };

  // Prepare data for CSV export
  const formatMembersForExport = (memberType: 'owner' | 'tenant'): ExportableMember[] => {
    if (!members) return [] as ExportableMember[];
    
    return members
      .filter(member => member.member_type === memberType)
      .map(member => ({
        flat_number: member.flat_number || '',
        wing_building_no: member.wing_building_no || '',
        phone: member.phone || '',
        email: member.email || '',
        flat_owner_name: member.flat_owner_name || '',
        tenant_name: member.tenant_name,
        owner_contact: member.owner_contact || '',
        tenant_contact: member.tenant_contact,
        flat_type: member.flat_type || '',
        flat_area_sqft: Number(member.flat_area_sqft || 0),
        four_wheelers: Number(member.four_wheelers || 0),
        two_wheelers: Number(member.two_wheelers || 0),
        member_type: member.member_type || 'owner',
        has_maid: member.has_maid || false,
        has_pet: member.has_pet || false,
        has_share_certificate: member.has_share_certificate || false,
        stilt: member.stilt || false,
        remarks: member.remarks || '',
        maintenance_charge: Number(member.maintenance_charge || 0),
        parking_charges: Number(member.parking_charges || 0),
        outstanding: Number(member.outstanding || 0),
        status: member.status || 'active',
        // Tenant specific fields
        has_rent_agreement: member.has_rent_agreement,
        has_police_verification: member.has_police_verification,
        has_noc: member.has_noc,
        has_id_proof: member.has_id_proof,
        has_electricity_bill: member.has_electricity_bill,
        has_property_tax: member.has_property_tax,
        has_maintenance_receipt: member.has_maintenance_receipt,
      })) as ExportableMember[];
  };

  // Get template data for CSV import
  const getTemplate = (memberType: 'owner' | 'tenant'): ExportableMember[] => {
    const baseTemplate = {
      flat_number: 'A-101',
      wing_building_no: 'A',
      phone: '9876543210',
      email: 'member@example.com',
      flat_owner_name: 'John Doe',
      owner_contact: '9876543211',
      flat_type: '2BHK',
      flat_area_sqft: 1000,
      four_wheelers: 1,
      two_wheelers: 2,
      has_maid: false,
      has_pet: false,
      has_share_certificate: true,
      member_type: memberType,
      stilt: false,
      remarks: 'Sample data',
      maintenance_charge: 2000,
      parking_charges: 500,
      outstanding: 0,
      status: 'active',
      tenant_name: undefined,
      tenant_contact: undefined,
    } as ExportableMember;
    
    if (memberType === 'tenant') {
      return [{
        ...baseTemplate,
        tenant_name: 'Jane Smith',
        tenant_contact: '9876543212',
        has_rent_agreement: true,
        has_police_verification: true,
        has_noc: true,
        has_id_proof: true,
        has_electricity_bill: true,
        has_property_tax: false,
        has_maintenance_receipt: true,
      }] as ExportableMember[];
    }
    
    return [baseTemplate] as ExportableMember[];
  };

  // Validate imported data
  const validateImport = (data: any[]) => {
    // Basic validation - check for required fields
    const requiredFields = ['flat_number', 'phone', 'flat_owner_name'];
    const valid = data.every(row => 
      requiredFields.every(field => row[field] && row[field].toString().trim() !== '')
    );
    
    return { 
      valid, 
      message: valid ? '' : 'Some records are missing required fields (flat number, phone, or flat owner name)'
    };
  };

  // Handle bulk import
  const handleBulkImport = async (data: any[]) => {
    if (!selectedSociety) {
      toast.error('Please select a society first');
      return;
    }
    
    try {
      // Format data for import
      const membersToImport = data.map(item => ({
        society_id: selectedSociety,
        user_id: crypto.randomUUID(),
        member_type: importType || 'owner',
        flat_number: item.flat_number,
        wing_building_no: item.wing_building_no || '',
        phone: item.phone,
        email: item.email || '',
        flat_owner_name: item.flat_owner_name || '',
        tenant_name: item.tenant_name || '',
        owner_contact: item.owner_contact || '',
        tenant_contact: item.tenant_contact || '',
        flat_type: item.flat_type || '',
        flat_area_sqft: Number(item.flat_area_sqft || 0),
        four_wheelers: Number(item.four_wheelers || 0),
        two_wheelers: Number(item.two_wheelers || 0),
        has_maid: Boolean(item.has_maid === 'true' || item.has_maid === true),
        has_pet: Boolean(item.has_pet === 'true' || item.has_pet === true),
        has_share_certificate: Boolean(item.has_share_certificate === 'true' || item.has_share_certificate === true),
        stilt: Boolean(item.stilt === 'true' || item.stilt === true),
        remarks: item.remarks || '',
        maintenance_charge: Number(item.maintenance_charge || 0),
        parking_charges: Number(item.parking_charges || 0),
        outstanding: Number(item.outstanding || 0),
        status: item.status || 'active',
        // Tenant specific fields
        has_rent_agreement: Boolean(item.has_rent_agreement === 'true' || item.has_rent_agreement === true),
        has_police_verification: Boolean(item.has_police_verification === 'true' || item.has_police_verification === true),
        has_noc: Boolean(item.has_noc === 'true' || item.has_noc === true),
        has_id_proof: Boolean(item.has_id_proof === 'true' || item.has_id_proof === true),
        has_electricity_bill: Boolean(item.has_electricity_bill === 'true' || item.has_electricity_bill === true),
        has_property_tax: Boolean(item.has_property_tax === 'true' || item.has_property_tax === true),
        has_maintenance_receipt: Boolean(item.has_maintenance_receipt === 'true' || item.has_maintenance_receipt === true),
      }));
      
      // Insert the data
      const { error } = await supabase
        .from('society_members')
        .insert(membersToImport);
      
      if (error) throw error;
      
      queryClient.invalidateQueries({ queryKey: ['members', selectedSociety] });
      toast.success(`Successfully imported ${membersToImport.length} members`);
      setIsImportDialogOpen(false);
    } catch (error) {
      console.error('Import error:', error);
      toast.error('Failed to import members. Please check the data format and try again.');
    }
  };

  // Handle import dialog open
  const handleImportDialogOpen = (type: 'owner' | 'tenant') => {
    setImportType(type);
    setIsImportDialogOpen(true);
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Society Members</h1>
        
        <div className="flex items-center gap-4">
          <Select
            value={selectedSociety || ''}
            onValueChange={(value) => setSelectedSociety(value)}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select Society" />
            </SelectTrigger>
            <SelectContent>
              {societies?.map((society) => (
                <SelectItem key={society.id} value={society.id}>
                  {society.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Add Bulk
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => handleImportDialogOpen('owner')}>
                  Import Owners
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => handleImportDialogOpen('tenant')}>
                  Import Tenants
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            <Button 
              onClick={() => {
                if (!selectedSociety) {
                  toast.error('Please select a society first');
                  return;
                }
                setIsAddOpen(true);
                form.setValue('society_id', selectedSociety);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Member
            </Button>
          </div>
        </div>
      </div>
      
      {/* Search and Export */}
      <div className="flex justify-between items-center">
        <div className="relative w-72">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search members..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Download className="h-4 w-4" />
                Export
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>
                <CsvExporter
                  data={formatMembersForExport('owner')}
                  filename="owners"
                  buttonText="Export Owners"
                  disabled={!members?.length}
                />
              </DropdownMenuItem>
              <DropdownMenuItem>
                <CsvExporter
                  data={formatMembersForExport('tenant')}
                  filename="tenants"
                  buttonText="Export Tenants"
                  disabled={!members?.length}
                />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Download className="h-4 w-4" />
                Templates
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>
                <CsvExporter
                  data={getTemplate('owner')}
                  filename="owners_template"
                  buttonText="Owner Template"
                />
              </DropdownMenuItem>
              <DropdownMenuItem>
                <CsvExporter
                  data={getTemplate('tenant')}
                  filename="tenants_template"
                  buttonText="Tenant Template"
                />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Members List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-left">Flat</th>
              <th className="px-4 py-3 text-left">Owner</th>
              <th className="px-4 py-3 text-left">Tenant</th>
              <th className="px-4 py-3 text-left">Phone</th>
              <th className="px-4 py-3 text-left">Type</th>
              <th className="px-4 py-3 text-left">Documents</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loadingMembers ? (
              <tr>
                <td colSpan={8} className="px-4 py-3 text-center">Loading...</td>
              </tr>
            ) : filteredMembers?.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-3 text-center">No members found</td>
              </tr>
            ) : (
              filteredMembers?.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    {member.wing_building_no} {member.flat_number}
                  </td>
                  <td className="px-4 py-3">{member.flat_owner_name}</td>
                  <td className="px-4 py-3">{member.tenant_name || '-'}</td>
                  <td className="px-4 py-3">{member.phone}</td>
                  <td className="px-4 py-3 capitalize">{member.member_type}</td>
                  <td className="px-4 py-3">
                    {member.member_type === 'tenant' ? (
                      <div className="flex items-center gap-1">
                        {member.has_rent_agreement ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                      </div>
                    ) : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      member.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100'
                    }`}>
                      {member.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger>
                        <MoreHorizontal className="h-5 w-5" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>View Details</DropdownMenuItem>
                        <DropdownMenuItem>Edit</DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600">Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* Add Member Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[800px] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Member</DialogTitle>
            <DialogDescription>
              Enter the details of the new society member
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                        <SelectItem value="owner">Owner</SelectItem>
                        <SelectItem value="tenant">Tenant</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="flat_owner_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Owner Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter owner name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="wing_building_no"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Wing/Building</FormLabel>
                      <FormControl>
                        <Input placeholder="Wing/Building" {...field} />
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
                        <Input placeholder="Flat Number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="flat_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Flat Type</FormLabel>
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
                          <SelectItem value="1 BHK">1 BHK</SelectItem>
                          <SelectItem value="2 BHK">2 BHK</SelectItem>
                          <SelectItem value="3 BHK">3 BHK</SelectItem>
                          <SelectItem value="4 BHK">4 BHK</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Primary Contact</FormLabel>
                      <FormControl>
                        <Input placeholder="Phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="Email address" {...field} />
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
                      <FormLabel>Owner Contact</FormLabel>
                      <FormControl>
                        <Input placeholder="Alternative contact" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="four_wheelers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>4-Wheelers</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" {...field} />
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
                      <FormLabel>2-Wheelers</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="stilt"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-end space-x-3 space-y-0 py-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel>Stilt Parking</FormLabel>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="maintenance_charge"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Maintenance</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="parking_charges"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Parking Charges</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="outstanding"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Outstanding</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="flex flex-row items-start space-x-3 space-y-0 py-4">
                <FormField
                  control={form.control}
                  name="has_maid"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-end space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel>Maid</FormLabel>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="has_pet"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-end space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel>Pet</FormLabel>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="has_share_certificate"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-end space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel>Share Certificate</FormLabel>
                    </FormItem>
                  )}
                />
              </div>
              
              {memberType === 'tenant' && (
                <>
                  <div className="border-t pt-4 mt-4">
                    <h3 className="font-medium">Tenant Information</h3>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="tenant_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tenant Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter tenant name" {...field} />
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
                          <FormLabel>Tenant Contact</FormLabel>
                          <FormControl>
                            <Input placeholder="Phone number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="border-t pt-4">
                    <h3 className="font-medium mb-2">Document Verification</h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                      <FormField
                        control={form.control}
                        name="has_rent_agreement"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel>Rent Agreement</FormLabel>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="has_police_verification"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel>Police Verification</FormLabel>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="has_noc"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel>Previous Society NOC</FormLabel>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="has_id_proof"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel>ID Proof (Aadhaar/PAN)</FormLabel>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="has_electricity_bill"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel>Electricity Bill</FormLabel>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="has_property_tax"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel>Property Tax</FormLabel>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="has_maintenance_receipt"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel>Maintenance Receipt</FormLabel>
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
                  <FormItem>
                    <FormLabel>Remarks</FormLabel>
                    <FormControl>
                      <Input placeholder="Any additional notes" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={addMemberMutation.isPending}>
                  {addMemberMutation.isPending ? 'Saving...' : 'Save Member'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* CSV Import Dialog - Separated from dropdown to fix issue */}
      <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import {importType === 'owner' ? 'Owners' : 'Tenants'}</DialogTitle>
            <DialogDescription>
              Upload a CSV file with {importType === 'owner' ? 'owner' : 'tenant'} details
            </DialogDescription>
          </DialogHeader>
          
          <CsvImporter
            onImport={handleBulkImport}
            validationFn={validateImport}
            title={`Import ${importType === 'owner' ? 'Owners' : 'Tenants'}`}
            description={`Upload a CSV file with ${importType === 'owner' ? 'owner' : 'tenant'} details`}
            buttonText={`Import ${importType === 'owner' ? 'Owners' : 'Tenants'}`}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MemberPage;

