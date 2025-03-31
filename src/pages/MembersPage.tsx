import { useState, useEffect } from 'react';
import { Users, Plus, UploadCloud, User as UserIcon, Download } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import PageLayout from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase, getSocietiesTable, getSocietyMembersTable } from '@/integrations/supabase/client';
import { Society } from '@/lib/database.types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const formSchema = z.object({
  user_id: z.string().nonempty({ message: "Member is required" }),
  society_id: z.string().nonempty({ message: "Society is required" }),
  member_type: z.string().nonempty({ message: "Member type is required" }),
  user_type: z.string().nonempty({ message: "User type is required" }),
  flat_owner_name: z.string().optional(),
  tenant_name: z.string().optional(),
  wing_building_no: z.string().min(1, { message: "Wing/Building number is required" }),
  flat_no: z.string().min(1, { message: "Flat number is required" }),
  flat_type: z.string().min(1, { message: "Flat type is required" }),
  primary_contact: z.string().min(10, { message: "Primary contact must be at least 10 digits" }),
  email: z.string().email({ message: "Invalid email address" }).optional(),
  owner_contact: z.string().optional(),
  tenant_contact: z.string().optional(),
  two_wheelers: z.number().min(0).optional(),
  four_wheelers: z.number().min(0).optional(),
  stilt: z.boolean().optional(),
  parking_charges: z.number().min(0).optional(),
  maintenance_charge: z.number().min(0).optional(),
  outstanding: z.number().min(0).optional(),
  has_maid: z.boolean().optional(),
  has_pet: z.boolean().optional(),
  has_share_certificate: z.boolean().optional(),
  remarks: z.string().optional(),
});

const MembersPage = () => {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [societies, setSocieties] = useState<{ id: string; name: string }[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [selectedSociety, setSelectedSociety] = useState<string | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN;
  const isAdminOrManager = [UserRole.ADMIN, UserRole.MANAGER].includes(user?.role as UserRole);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      user_id: '',
      society_id: '',
      member_type: 'owner',
      user_type: 'MEMBER',
      flat_owner_name: '',
      tenant_name: '',
      wing_building_no: '',
      flat_no: '',
      flat_type: '1BHK',
      primary_contact: '',
      email: '',
      owner_contact: '',
      tenant_contact: '',
      two_wheelers: 0,
      four_wheelers: 0,
      stilt: false,
      parking_charges: 0,
      maintenance_charge: 0,
      outstanding: 0,
      has_maid: false,
      has_pet: false,
      has_share_certificate: false,
      remarks: '',
    },
  });

  const fetchMembers = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await getSocietyMembersTable()
        .select(`
          *,
          user:user_id(id, name, email, role),
          society:society_id(id, name)
        `);
      
      if (error) throw error;
      
      setMembers(data || []);
    } catch (error: any) {
      console.error('Error fetching members:', error);
      toast.error('Failed to fetch members');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSocieties = async () => {
    try {
      const { data, error } = await getSocietiesTable()
        .select('id, name')
        .eq('status', 'active');
      
      if (error) throw error;
      
      setSocieties(data || []);
    } catch (error: any) {
      console.error('Error fetching societies:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('auth_users')
        .select('id, name')
        .eq('role', 'MEMBER')
        .eq('active', true);
      
      if (error) throw error;
      
      setUsers(data || []);
    } catch (error: any) {
      console.error('Error fetching users:', error);
    }
  };

  useEffect(() => {
    fetchMembers();
    if (isAdminOrManager) {
      fetchSocieties();
      fetchUsers();
    }
  }, [isAdminOrManager]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      
      const { error: userUpdateError } = await supabase
        .from('auth_users')
        .update({ role: values.user_type })
        .eq('id', values.user_id);
      
      if (userUpdateError) throw userUpdateError;
      
      const memberData = {
        user_id: values.user_id,
        society_id: values.society_id,
        flat_number: `${values.wing_building_no}-${values.flat_no}`,
        phone: values.primary_contact,
        status: 'active',
        member_type: values.member_type,
        user_type: values.user_type,
        flat_owner_name: values.flat_owner_name,
        tenant_name: values.tenant_name,
        wing_building_no: values.wing_building_no,
        flat_type: values.flat_type,
        email: values.email,
        owner_contact: values.owner_contact,
        tenant_contact: values.tenant_contact,
        two_wheelers: values.two_wheelers,
        four_wheelers: values.four_wheelers,
        stilt: values.stilt,
        parking_charges: values.parking_charges,
        maintenance_charge: values.maintenance_charge,
        outstanding: values.outstanding,
        has_maid: values.has_maid,
        has_pet: values.has_pet,
        has_share_certificate: values.has_share_certificate,
        remarks: values.remarks
      };
      
      const { error } = await getSocietyMembersTable().insert(memberData);
      
      if (error) throw error;
      
      toast.success('Member added successfully');
      form.reset();
      setIsDialogOpen(false);
      fetchMembers();
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(error.message || 'Failed to add member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }
    
    if (!selectedSociety) {
      toast.error('Please select a society before uploading');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const csvData = event.target?.result as string;
        const rows = csvData.split('\n');
        const headers = rows[0].split(',');
        
        const requiredHeaders = ['Member Type', 'FLAT OWNER NAME', 'WING/BUILDING NO', 'FLAT NO.', 'PRIMARY CONTACT NO', 'User Type'];
        const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
        
        if (missingHeaders.length > 0) {
          toast.error(`Missing required headers: ${missingHeaders.join(', ')}`);
          return;
        }
        
        const processedRows = rows.slice(1).filter(row => row.trim()).map(row => {
          const values = row.split(',');
          const rowData: Record<string, any> = {};
          
          headers.forEach((header, index) => {
            rowData[header] = values[index] ? values[index].trim() : '';
          });

          const generatedEmail = rowData['Email ID'] || 
            `member_${rowData['WING/BUILDING NO']}_${rowData['FLAT NO.']}_${rowData['PRIMARY CONTACT NO'].substring(0, 4)}@example.com`;
          
          return {
            society_id: selectedSociety,
            flat_number: `${rowData['WING/BUILDING NO']}-${rowData['FLAT NO.']}`,
            phone: rowData['PRIMARY CONTACT NO'],
            status: 'active',
            member_type: rowData['Member Type'],
            user_type: rowData['User Type'] || 'MEMBER',
            flat_owner_name: rowData['FLAT OWNER NAME'],
            tenant_name: rowData['TENANT NAME'],
            wing_building_no: rowData['WING/BUILDING NO'],
            flat_no: rowData['FLAT NO.'],
            flat_type: rowData['Flat Type'],
            email: generatedEmail,
            owner_contact: rowData['OWNER CONTACT NO.'],
            tenant_contact: rowData['TENANT CONTACT NO.'],
            two_wheelers: parseInt(rowData['2 wheelers']) || 0,
            four_wheelers: parseInt(rowData['4 wheeler']) || 0,
            stilt: rowData['Stilt']?.toLowerCase() === 'yes',
            parking_charges: parseFloat(rowData['Parking charges P.M.']) || 0,
            maintenance_charge: parseFloat(rowData['Maintenance charge']) || 0,
            outstanding: parseFloat(rowData['Outstanding']) || 0,
            has_maid: rowData['Maid']?.toLowerCase() === 'yes',
            has_pet: rowData['Pet']?.toLowerCase() === 'yes',
            has_share_certificate: rowData['Share certificate']?.toLowerCase() === 'yes',
            remarks: rowData['Remark']
          };
        });
        
        for (let i = 0; i < processedRows.length; i++) {
          const row = processedRows[i];
          const userEmail = row.email;
          
          const { data: existingUser, error: checkError } = await supabase
            .from('auth_users')
            .select('id')
            .eq('email', userEmail)
            .maybeSingle();
          
          if (checkError) {
            console.error('Error checking user existence:', checkError);
            continue;
          }
          
          if (!existingUser) {
            const { data: newUser, error: userError } = await supabase
              .from('auth_users')
              .insert({
                email: userEmail,
                password: 'Pass@123',
                name: row.flat_owner_name,
                role: row.user_type,
                active: true
              })
              .select()
              .single();
            
            if (userError) {
              console.error('Error creating user:', userError);
              continue;
            }
            
            processedRows[i] = { ...row, user_id: newUser.id };
          } else {
            const { error: updateError } = await supabase
              .from('auth_users')
              .update({ role: row.user_type })
              .eq('id', existingUser.id);
            
            if (updateError) {
              console.error('Error updating user role:', updateError);
            }
            
            processedRows[i] = { ...row, user_id: existingUser.id };
          }
        }
        
        if (processedRows.length > 0) {
          for (const row of processedRows) {
            const { error } = await getSocietyMembersTable().insert(row);
            if (error) {
              console.error('Error inserting member:', error);
              throw error;
            }
          }
          
          toast.success(`Successfully imported ${processedRows.length} members with default password "Pass@123" for new accounts`);
          setIsBulkDialogOpen(false);
          fetchMembers();
        } else {
          toast.error('No valid data found in the CSV file');
        }
      } catch (error: any) {
        console.error('Error processing CSV:', error);
        toast.error(error.message || 'Failed to process CSV file');
      }
    };
    
    reader.readAsText(file);
  };

  const downloadCsvTemplate = () => {
    const headers = [
      'Member Type',
      'FLAT OWNER NAME',
      'TENANT NAME',
      'WING/BUILDING NO',
      'FLAT NO.',
      'Flat Type',
      'PRIMARY CONTACT NO',
      'Email ID',
      'OWNER CONTACT NO.',
      'TENANT CONTACT NO.',
      'User Type',
      '2 wheelers',
      '4 wheeler',
      'Stilt',
      'Parking charges P.M.',
      'Maintenance charge',
      'Outstanding',
      'Maid',
      'Pet',
      'Share certificate',
      'Remark'
    ];
    
    const csvContent = headers.join(',') + '\n' + 
      'owner,John Doe,,A,101,2BHK,9876543210,john.doe@example.com,9876543210,,MEMBER,1,0,Yes,0,1000,0,No,No,Yes,\n' +
      'tenant,Jane Smith,Jane Smith,B,202,1BHK,8765432109,jane.smith@example.com,8765432109,8765432109,COMMITTEE,0,1,No,500,1500,0,Yes,No,No,\n' +
      'both,Bob Johnson,Alice Johnson,C,303,3BHK,7654321098,bob.johnson@example.com,7654321098,6543210987,SCT,1,1,Yes,1000,2000,500,No,Yes,Yes,Special needs';
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', 'society_members_template.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    toast.success('Template downloaded successfully with User Type examples');
  };

  return (
    <PageLayout title="Members" icon={<Users className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            Manage society members and their information.
          </p>
          
          {isAdminOrManager && (
            <div className="flex space-x-2">
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
              
              {isAdmin && (
                <Button variant="outline" onClick={() => setIsBulkDialogOpen(true)}>
                  <UploadCloud className="h-4 w-4 mr-2" />
                  Bulk Upload
                </Button>
              )}
            </div>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Total Members</h3>
            <div className="text-3xl font-bold text-primary">{members.length}</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Active Members</h3>
            <div className="text-3xl font-bold text-green-500">{members.filter(m => m.status === 'active').length}</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Societies</h3>
            <div className="text-3xl font-bold text-blue-500">{societies.length}</div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg border p-6">
          <h3 className="font-medium mb-4">Member Directory</h3>
          {members.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No members found. {isAdminOrManager ? 'Add members to get started.' : 'Contact your administrator for more information.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Member</th>
                    <th className="text-left py-2 font-medium">Society</th>
                    <th className="text-left py-2 font-medium">Type</th>
                    <th className="text-left py-2 font-medium">User Type</th>
                    <th className="text-left py-2 font-medium">Flat Number</th>
                    <th className="text-left py-2 font-medium">Contact</th>
                    <th className="text-left py-2 font-medium">Status</th>
                    {isAdminOrManager && <th className="text-left py-2 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => (
                    <tr key={member.id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-3 flex items-center">
                        <UserIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                        {member.user?.name || 'Unknown User'}
                      </td>
                      <td className="py-3">{member.society?.name || 'Unknown Society'}</td>
                      <td className="py-3 capitalize">{member.member_type || 'Owner'}</td>
                      <td className="py-3">{member.user?.role || 'MEMBER'}</td>
                      <td className="py-3">{member.flat_number || '--'}</td>
                      <td className="py-3">{member.phone || '--'}</td>
                      <td className="py-3">
                        <span className={`inline-block px-2 py-1 rounded-full text-xs ${
                          member.status === 'active' 
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {member.status}
                        </span>
                      </td>
                      {isAdminOrManager && (
                        <td className="py-3">
                          <Button variant="outline" size="sm">
                            Manage
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="md:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Member</DialogTitle>
            <DialogDescription>
              Add a new member to a society with detailed information.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="user_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>User Account</FormLabel>
                      <Select 
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a user" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {users.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="user_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>User Type</FormLabel>
                      <Select 
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select user type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="MEMBER">Regular Member</SelectItem>
                          <SelectItem value="SCT">SCT</SelectItem>
                          <SelectItem value="COMMITTEE">Committee</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        This determines user's permissions in the system
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="society_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Society</FormLabel>
                    <Select 
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a society" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {societies.map((society) => (
                          <SelectItem key={society.id} value={society.id}>
                            {society.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="member_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Member Type</FormLabel>
                    <Select 
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select member type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="owner">Flat Owner</SelectItem>
                        <SelectItem value="tenant">Tenant</SelectItem>
                        <SelectItem value="both">Owner & Tenant</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="flat_owner_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Flat Owner Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter flat owner name" />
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
                        <Input {...field} placeholder="Enter tenant name (if applicable)" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="wing_building_no"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Wing/Building Number</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter wing or building" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="flat_no"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Flat Number</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter flat number" />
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
                      <FormLabel>Flat Type</FormLabel>
                      <Select 
                        value={field.value}
                        onValueChange={field.onChange}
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
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="primary_contact"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Primary Contact Number</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter primary contact" />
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
                      <FormLabel>Owner Contact (If different)</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter owner contact" />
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
                        <Input {...field} placeholder="Enter tenant contact" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" placeholder="Enter email address" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="two_wheelers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>2 Wheelers</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          min="0"
                          onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="four_wheelers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>4 Wheelers</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          min="0"
                          onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="stilt"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-2 space-y-0 p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Stilt Parking Available
                      </FormLabel>
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="parking_charges"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Parking Charges (P.M.)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          min="0"
                          step="0.01"
                          onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="maintenance_charge"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Maintenance Charge</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          min="0"
                          step="0.01"
                          onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                        />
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
                      <FormLabel>Outstanding Amount</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          min="0"
                          step="0.01"
                          onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <FormField
                  control={form.control}
                  name="has_maid"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-2 space-y-0 p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Has Maid
                      </FormLabel>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="has_pet"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-2 space-y-0 p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Has Pet
                      </FormLabel>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="has_share_certificate"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-2 space-y-0 p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Has Share Certificate
                      </FormLabel>
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="remarks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Remarks</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Any additional information" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Adding...' : 'Add Member'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Bulk Upload Members</DialogTitle>
            <DialogDescription>
              Upload a CSV file with member details to add multiple members at once. All new members will be created with the default password "Pass@123".
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="mb-4">
              <Button 
                variant="outline" 
                onClick={downloadCsvTemplate}
                className="w-full flex items-center justify-center"
              >
                <Download className="h-4 w-4 mr-2" />
                Download CSV Template
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                Download the template, which includes examples for different user types (MEMBER, COMMITTEE, SCT).
              </p>
            </div>
            
            <div>
              <FormLabel>Select Society for Upload</FormLabel>
              <Select
                value={selectedSociety || undefined}
                onValueChange={setSelectedSociety}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select society for these members" />
                </SelectTrigger>
                <SelectContent>
                  {societies.map((society) => (
                    <SelectItem key={society.id} value={society.id}>
                      {society.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                All members in the CSV will be added to this society.
              </p>
            </div>
            
            <div className="border-2 border-dashed rounded-lg p-6 text-center mt-4">
              <UploadCloud className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <div className="text-sm text-muted-foreground mb-2">
                Drag and drop your filled CSV file or click to browse
              </div>
              <Input 
                type="file" 
                className="hidden" 
                id="csv-upload" 
                accept=".csv"
                onChange={handleBulkUpload}
                disabled={!selectedSociety}
              />
              <Button 
                variant="outline" 
                onClick={() => document.getElementById('csv-upload')?.click()}
                disabled={!selectedSociety}
              >
                Browse Files
              </Button>
            </div>
            
            <div className="text-xs text-muted-foreground">
              <p className="font-medium mb-1">Important notes:</p>
              <p>1. Ensure data is in the correct format as per template</p>
              <p>2. Required fields: Member Type, FLAT OWNER NAME, WING/BUILDING NO, FLAT NO., PRIMARY CONTACT NO, User Type</p>
              <p>3. Valid User Types are: MEMBER (Regular Member), SCT, COMMITTEE</p>
              <p>4. For Yes/No fields use "Yes" or leave empty</p>
              <p>5. All new users will be created with password: <strong>Pass@123</strong></p>
              <p>6. If no email is provided, a system-generated one will be created</p>
            </div>
            
            <DialogFooter className="pt-4">
              <Button variant="outline" onClick={() => setIsBulkDialogOpen(false)}>
                Cancel
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
};

export default MembersPage;
