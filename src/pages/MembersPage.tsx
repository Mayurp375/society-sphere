
import React, { useState, useEffect } from 'react';
import {
  Plus,
  Download,
  Upload,
  Edit2,
  Trash2,
  Search,
  User,
  FileDown,
  ArrowDown,
  ArrowUp,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase, getSocietyMembersTable, getSocietiesTable } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { useSystemRulesContext } from '@/contexts/SystemRulesContext';

import PageLayout from '@/components/layout/PageLayout';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { SocietyMember } from '@/lib/database.types';

interface MemberDisplay {
  id: string;
  society_id: string;
  user_id: string;
  name: string;
  email: string | null;
  phone: string;
  address: string;
  flat_number: string;
  membership_date: string;
  created_at: string;
  flat_owner_name?: string | null;
  wing_building_no?: string | null;
  member_type?: string | null;
  tenant_name?: string | null;
  flat_type?: string | null;
  owner_contact?: string | null;
  tenant_contact?: string | null;
  two_wheelers?: number | null;
  four_wheelers?: number | null;
  stilt?: boolean | null;
  parking_charges?: number | null;
  maintenance_charge?: number | null;
  outstanding?: number | null;
  has_maid?: boolean | null;
  has_pet?: boolean | null;
  has_share_certificate?: boolean | null;
  remarks?: string | null;
}

const formSchema = z.object({
  society_id: z.string({ required_error: "Please select a society" }),
  member_type: z.string({ required_error: "Please select member type" }),
  flat_owner_name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  tenant_name: z.string().optional(),
  wing_building_no: z.string().optional(),
  flat_number: z.string().min(1, { message: "Flat number is required" }),
  flat_type: z.string().optional(),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
  email: z.string().email({ message: "Please enter a valid email address" }).optional(),
  owner_contact: z.string().optional(),
  tenant_contact: z.string().optional(),
  two_wheelers: z.coerce.number().int().min(0).default(0),
  four_wheelers: z.coerce.number().int().min(0).default(0),
  stilt: z.boolean().default(false),
  parking_charges: z.coerce.number().min(0).default(0),
  maintenance_charge: z.coerce.number().min(0).default(0),
  outstanding: z.coerce.number().min(0).default(0),
  has_maid: z.boolean().default(false),
  has_pet: z.boolean().default(false),
  has_share_certificate: z.boolean().default(false),
  remarks: z.string().optional(),
});

const bulkUploadSchema = z.object({
  society_id: z.string({ required_error: "Please select a society" }),
  csv_file: z.any(),
});

const MembersPage = () => {
  const { user } = useAuth();
  const { canAddMember } = useSystemRulesContext();
  const [members, setMembers] = useState<MemberDisplay[]>([]);
  const [societies, setSocieties] = useState<{ id: string; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isBulkUploadDialogOpen, setIsBulkUploadDialogOpen] = useState(false);
  const [currentMember, setCurrentMember] = useState<MemberDisplay | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortColumn, setSortColumn] = useState<keyof MemberDisplay | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  const isManager = user?.role === UserRole.MANAGER;
  const canManageMembers = canAddMember(user?.role || '');

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      society_id: '',
      member_type: 'MEMBER',
      flat_owner_name: '',
      tenant_name: '',
      wing_building_no: '',
      flat_number: '',
      flat_type: '',
      phone: '',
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
    }
  });

  const bulkUploadForm = useForm<z.infer<typeof bulkUploadSchema>>({
    resolver: zodResolver(bulkUploadSchema),
    defaultValues: {
      society_id: '',
      csv_file: null,
    }
  });

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        let societiesQuery = getSocietiesTable().select('id, name').eq('status', 'active');
        if (user?.role === UserRole.MANAGER && user?.societyId) {
          societiesQuery = societiesQuery.eq('id', user.societyId);
        }
        const { data: societiesData, error: societiesError } = await societiesQuery;
        if (societiesError) throw societiesError;
        setSocieties(societiesData || []);

        let membersQuery = getSocietyMembersTable().select('*');
        if (user?.role === UserRole.MANAGER && user?.societyId) {
          membersQuery = membersQuery.eq('society_id', user.societyId);
        }
        const { data: membersData, error: membersError } = await membersQuery;
        if (membersError) throw membersError;
        
        const transformedMembers: MemberDisplay[] = (membersData || []).map((member: SocietyMember) => ({
          id: member.id,
          society_id: member.society_id,
          user_id: member.user_id,
          name: member.flat_owner_name || 'Unknown',
          email: member.email || '',
          phone: member.phone,
          address: `${member.wing_building_no || ''} ${member.flat_number}`,
          flat_number: member.flat_number,
          membership_date: member.created_at || '',
          created_at: member.created_at || '',
          flat_owner_name: member.flat_owner_name,
          wing_building_no: member.wing_building_no,
          member_type: member.member_type,
          tenant_name: member.tenant_name,
          flat_type: member.flat_type,
          owner_contact: member.owner_contact,
          tenant_contact: member.tenant_contact,
          two_wheelers: member.two_wheelers,
          four_wheelers: member.four_wheelers,
          stilt: member.stilt,
          parking_charges: member.parking_charges,
          maintenance_charge: member.maintenance_charge,
          outstanding: member.outstanding,
          has_maid: member.has_maid,
          has_pet: member.has_pet,
          has_share_certificate: member.has_share_certificate,
          remarks: member.remarks,
        }));
        
        setMembers(transformedMembers);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user?.role, user?.societyId]);

  const filteredMembers = members.filter(member => {
    const query = searchQuery.toLowerCase();
    return (
      member.name.toLowerCase().includes(query) ||
      member.email?.toLowerCase().includes(query) ||
      member.phone.toLowerCase().includes(query) ||
      member.address.toLowerCase().includes(query)
    );
  });

  const sortedMembers = React.useMemo(() => {
    if (!sortColumn) return filteredMembers;

    return [...filteredMembers].sort((a, b) => {
      const aValue = a[sortColumn];
      const bValue = b[sortColumn];

      if (aValue === null || aValue === undefined) return sortDirection === 'asc' ? -1 : 1;
      if (bValue === null || bValue === undefined) return sortDirection === 'asc' ? 1 : -1;

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
      }

      return 0;
    });
  }, [filteredMembers, sortColumn, sortDirection]);

  const handleAddMember = async (data: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      const { error } = await getSocietyMembersTable()
        .insert({
          society_id: data.society_id,
          member_type: data.member_type,
          flat_owner_name: data.flat_owner_name,
          tenant_name: data.tenant_name || null,
          wing_building_no: data.wing_building_no || null,
          flat_number: data.flat_number,
          flat_type: data.flat_type || null,
          phone: data.phone,
          email: data.email || null,
          owner_contact: data.owner_contact || null,
          tenant_contact: data.tenant_contact || null,
          two_wheelers: data.two_wheelers,
          four_wheelers: data.four_wheelers,
          stilt: data.stilt,
          parking_charges: data.parking_charges,
          maintenance_charge: data.maintenance_charge,
          outstanding: data.outstanding,
          has_maid: data.has_maid,
          has_pet: data.has_pet,
          has_share_certificate: data.has_share_certificate,
          remarks: data.remarks || null,
          user_id: user?.id || '00000000-0000-0000-0000-000000000000',
        });

      if (error) throw error;

      setIsAddDialogOpen(false);
      form.reset();
      toast.success('Member added successfully');

      let membersQuery = getSocietyMembersTable().select('*');
      if (user?.role === UserRole.MANAGER && user?.societyId) {
        membersQuery = membersQuery.eq('society_id', user.societyId);
      }
      const { data: membersData, error: membersError } = await membersQuery;
      if (membersError) throw membersError;
      
      const transformedMembers: MemberDisplay[] = (membersData || []).map((member: SocietyMember) => ({
        id: member.id,
        society_id: member.society_id,
        user_id: member.user_id,
        name: member.flat_owner_name || 'Unknown',
        email: member.email || '',
        phone: member.phone,
        address: `${member.wing_building_no || ''} ${member.flat_number}`,
        flat_number: member.flat_number,
        membership_date: member.created_at || '',
        created_at: member.created_at || '',
        flat_owner_name: member.flat_owner_name,
        wing_building_no: member.wing_building_no,
        member_type: member.member_type,
        tenant_name: member.tenant_name,
        flat_type: member.flat_type,
        owner_contact: member.owner_contact,
        tenant_contact: member.tenant_contact,
        two_wheelers: member.two_wheelers,
        four_wheelers: member.four_wheelers,
        stilt: member.stilt,
        parking_charges: member.parking_charges,
        maintenance_charge: member.maintenance_charge,
        outstanding: member.outstanding,
        has_maid: member.has_maid,
        has_pet: member.has_pet,
        has_share_certificate: member.has_share_certificate,
        remarks: member.remarks,
      }));
      
      setMembers(transformedMembers);
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(error.message || 'Failed to add member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditMember = async (data: z.infer<typeof formSchema>) => {
    if (!currentMember) return;

    try {
      setIsLoading(true);
      const { error } = await getSocietyMembersTable()
        .update({
          society_id: data.society_id,
          member_type: data.member_type,
          flat_owner_name: data.flat_owner_name,
          tenant_name: data.tenant_name || null,
          wing_building_no: data.wing_building_no || null,
          flat_number: data.flat_number,
          flat_type: data.flat_type || null,
          phone: data.phone,
          email: data.email || null,
          owner_contact: data.owner_contact || null,
          tenant_contact: data.tenant_contact || null,
          two_wheelers: data.two_wheelers,
          four_wheelers: data.four_wheelers,
          stilt: data.stilt,
          parking_charges: data.parking_charges,
          maintenance_charge: data.maintenance_charge,
          outstanding: data.outstanding,
          has_maid: data.has_maid,
          has_pet: data.has_pet,
          has_share_certificate: data.has_share_certificate,
          remarks: data.remarks || null,
        })
        .eq('id', currentMember.id);

      if (error) throw error;

      setIsEditDialogOpen(false);
      setCurrentMember(null);
      toast.success('Member updated successfully');

      let membersQuery = getSocietyMembersTable().select('*');
      if (user?.role === UserRole.MANAGER && user?.societyId) {
        membersQuery = membersQuery.eq('society_id', user.societyId);
      }
      const { data: membersData, error: membersError } = await membersQuery;
      if (membersError) throw membersError;
      
      const transformedMembers: MemberDisplay[] = (membersData || []).map((member: SocietyMember) => ({
        id: member.id,
        society_id: member.society_id,
        user_id: member.user_id,
        name: member.flat_owner_name || 'Unknown',
        email: member.email || '',
        phone: member.phone,
        address: `${member.wing_building_no || ''} ${member.flat_number}`,
        flat_number: member.flat_number,
        membership_date: member.created_at || '',
        created_at: member.created_at || '',
        flat_owner_name: member.flat_owner_name,
        wing_building_no: member.wing_building_no,
        member_type: member.member_type,
        tenant_name: member.tenant_name,
        flat_type: member.flat_type,
        owner_contact: member.owner_contact,
        tenant_contact: member.tenant_contact,
        two_wheelers: member.two_wheelers,
        four_wheelers: member.four_wheelers,
        stilt: member.stilt,
        parking_charges: member.parking_charges,
        maintenance_charge: member.maintenance_charge,
        outstanding: member.outstanding,
        has_maid: member.has_maid,
        has_pet: member.has_pet,
        has_share_certificate: member.has_share_certificate,
        remarks: member.remarks,
      }));
      
      setMembers(transformedMembers);
    } catch (error: any) {
      console.error('Error updating member:', error);
      toast.error(error.message || 'Failed to update member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteMember = async () => {
    if (!currentMember) return;

    try {
      setIsLoading(true);
      const { error } = await getSocietyMembersTable()
        .delete()
        .eq('id', currentMember.id);

      if (error) throw error;

      setIsDeleteDialogOpen(false);
      setCurrentMember(null);
      toast.success('Member deleted successfully');

      let membersQuery = getSocietyMembersTable().select('*');
      if (user?.role === UserRole.MANAGER && user?.societyId) {
        membersQuery = membersQuery.eq('society_id', user.societyId);
      }
      const { data: membersData, error: membersError } = await membersQuery;
      if (membersError) throw membersError;
      
      const transformedMembers: MemberDisplay[] = (membersData || []).map((member: SocietyMember) => ({
        id: member.id,
        society_id: member.society_id,
        user_id: member.user_id,
        name: member.flat_owner_name || 'Unknown',
        email: member.email || '',
        phone: member.phone,
        address: `${member.wing_building_no || ''} ${member.flat_number}`,
        flat_number: member.flat_number,
        membership_date: member.created_at || '',
        created_at: member.created_at || '',
        flat_owner_name: member.flat_owner_name,
        wing_building_no: member.wing_building_no,
        member_type: member.member_type,
        tenant_name: member.tenant_name,
        flat_type: member.flat_type,
        owner_contact: member.owner_contact,
        tenant_contact: member.tenant_contact,
        two_wheelers: member.two_wheelers,
        four_wheelers: member.four_wheelers,
        stilt: member.stilt,
        parking_charges: member.parking_charges,
        maintenance_charge: member.maintenance_charge,
        outstanding: member.outstanding,
        has_maid: member.has_maid,
        has_pet: member.has_pet,
        has_share_certificate: member.has_share_certificate,
        remarks: member.remarks,
      }));
      
      setMembers(transformedMembers);
    } catch (error: any) {
      console.error('Error deleting member:', error);
      toast.error(error.message || 'Failed to delete member');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkUpload = async (data: z.infer<typeof bulkUploadSchema>) => {
    try {
      setIsLoading(true);
      if (!data.csv_file) {
        toast.error('Please select a CSV file');
        return;
      }

      const file = data.csv_file[0];
      const reader = new FileReader();

      reader.onload = async (e: any) => {
        const binaryStr = e.target.result;
        const workbook = XLSX.read(binaryStr, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const csvData: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const headers = csvData[0];
        const rows = csvData.slice(1);

        const membersToInsert = rows.map((row: any) => {
          const csv: any = {};
          headers.forEach((header: any, index: number) => {
            csv[header] = row[index];
          });

          const memberData: any = {
            society_id: data.society_id,
            member_type: csv.member_type || 'MEMBER',
            flat_owner_name: csv.flat_owner_name || '',
            tenant_name: csv.tenant_name || null,
            wing_building_no: csv.wing_building_no || null,
            flat_number: csv.flat_no || '',
            flat_type: csv.flat_type || null,
            phone: csv.primary_contact_no || '',
            email: csv.email_id || null,
            owner_contact: csv.owner_contact_no || null,
            tenant_contact: csv.tenant_contact_no || null,
            two_wheelers: Number(csv.two_wheelers) || 0,
            four_wheelers: Number(csv.four_wheeler) || 0,
            stilt: csv.stilt === 'Yes' || csv.stilt === 'true' || csv.stilt === true,
            parking_charges: Number(csv.parking_charges) || 0,
            maintenance_charge: Number(csv.maintenance_charge) || 0,
            outstanding: Number(csv.outstanding) || 0,
            has_maid: csv.maid === 'Yes' || csv.maid === 'true' || csv.maid === true,
            has_pet: csv.pet === 'Yes' || csv.pet === 'true' || csv.pet === true,
            has_share_certificate: csv.share_certificate === 'Yes' || csv.share_certificate === 'true' || csv.share_certificate === true,
            remarks: csv.remark || null,
            user_id: user?.id || '00000000-0000-0000-0000-000000000000',
            created_at: new Date().toISOString(),
          };

          return memberData;
        });

        const { error } = await getSocietyMembersTable().insert(membersToInsert);

        if (error) throw error;

        toast.success('Members uploaded successfully');
        setIsBulkUploadDialogOpen(false);
        bulkUploadForm.reset();

        let membersQuery = getSocietyMembersTable().select('*');
        if (user?.role === UserRole.MANAGER && user?.societyId) {
          membersQuery = membersQuery.eq('society_id', user.societyId);
        }
        const { data: membersData, error: membersError } = await membersQuery;
        if (membersError) throw membersError;
        
        const transformedMembers: MemberDisplay[] = (membersData || []).map((member: SocietyMember) => ({
          id: member.id,
          society_id: member.society_id,
          user_id: member.user_id,
          name: member.flat_owner_name || 'Unknown',
          email: member.email || '',
          phone: member.phone,
          address: `${member.wing_building_no || ''} ${member.flat_number}`,
          flat_number: member.flat_number,
          membership_date: member.created_at || '',
          created_at: member.created_at || '',
          flat_owner_name: member.flat_owner_name,
          wing_building_no: member.wing_building_no,
          member_type: member.member_type,
          tenant_name: member.tenant_name,
          flat_type: member.flat_type,
          owner_contact: member.owner_contact,
          tenant_contact: member.tenant_contact,
          two_wheelers: member.two_wheelers,
          four_wheelers: member.four_wheelers,
          stilt: member.stilt,
          parking_charges: member.parking_charges,
          maintenance_charge: member.maintenance_charge,
          outstanding: member.outstanding,
          has_maid: member.has_maid,
          has_pet: member.has_pet,
          has_share_certificate: member.has_share_certificate,
          remarks: member.remarks,
        }));
        
        setMembers(transformedMembers);
      };

      reader.onerror = () => {
        toast.error('Error reading CSV file');
        setIsLoading(false);
      };

      reader.onabort = () => {
        toast.error('File reading aborted');
        setIsLoading(false);
      };

      reader.readAsBinaryString(file);
    } catch (error: any) {
      console.error('Error uploading members:', error);
      toast.error(error.message || 'Failed to upload members');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const headers = [
      "member_type", 
      "flat_owner_name", 
      "tenant_name", 
      "wing_building_no", 
      "flat_no", 
      "flat_type", 
      "primary_contact_no", 
      "email_id", 
      "owner_contact_no", 
      "tenant_contact_no", 
      "two_wheelers", 
      "four_wheeler", 
      "stilt", 
      "parking_charges", 
      "maintenance_charge", 
      "outstanding", 
      "maid", 
      "pet", 
      "share_certificate", 
      "remark"
    ];
    
    const worksheet = XLSX.utils.aoa_to_sheet([headers]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "MembersTemplate");
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    saveAs(blob, "members_template.csv");
  };

  const openEditDialog = (member: MemberDisplay) => {
    setCurrentMember(member);
    form.reset({
      society_id: member.society_id,
      member_type: member.member_type || 'MEMBER',
      flat_owner_name: member.flat_owner_name || '',
      tenant_name: member.tenant_name || '',
      wing_building_no: member.wing_building_no || '',
      flat_number: member.flat_number,
      flat_type: member.flat_type || '',
      phone: member.phone,
      email: member.email || '',
      owner_contact: member.owner_contact || '',
      tenant_contact: member.tenant_contact || '',
      two_wheelers: member.two_wheelers || 0,
      four_wheelers: member.four_wheelers || 0,
      stilt: member.stilt || false,
      parking_charges: member.parking_charges || 0,
      maintenance_charge: member.maintenance_charge || 0,
      outstanding: member.outstanding || 0,
      has_maid: member.has_maid || false,
      has_pet: member.has_pet || false,
      has_share_certificate: member.has_share_certificate || false,
      remarks: member.remarks || '',
    });
    setIsEditDialogOpen(true);
  };

  const confirmDeleteMember = (member: MemberDisplay) => {
    setCurrentMember(member);
    setIsDeleteDialogOpen(true);
  };

  const getSocietyName = (societyId: string) => {
    const society = societies.find(s => s.id === societyId);
    return society ? society.name : 'Unknown';
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const renderMemberTypeText = (memberType: string | null | undefined) => {
    if (!memberType) return 'Regular Member';
    
    switch(memberType.toUpperCase()) {
      case 'SCT': return 'SCT';
      case 'COMMITTEE': return 'Committee';
      default: return 'Regular Member';
    }
  };

  const setSorting = (column: keyof MemberDisplay) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const renderSortArrow = (column: keyof MemberDisplay) => {
    if (sortColumn === column) {
      return sortDirection === 'asc' ? <ArrowUp className="h-4 w-4 inline-block ml-1" /> : <ArrowDown className="h-4 w-4 inline-block ml-1" />;
    }
    return null;
  };

  return (
    <PageLayout title="Members Management" icon={<User className="h-6 w-6" />}>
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

          <div className="flex gap-2">
            {isAdmin && (
              <Button onClick={() => setIsBulkUploadDialogOpen(true)}>
                <Upload className="h-4 w-4 mr-2" />
                Bulk Upload
              </Button>
            )}
            {canManageMembers && (
              <Button onClick={handleDownloadTemplate}>
                <FileDown className="h-4 w-4 mr-2" />
                Download Template
              </Button>
            )}
            {canManageMembers && (
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
          </div>
        ) : (
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead onClick={() => setSorting('name')} className="cursor-pointer">
                    Name{renderSortArrow('name')}
                  </TableHead>
                  <TableHead onClick={() => setSorting('member_type')} className="cursor-pointer">
                    Member Type{renderSortArrow('member_type')}
                  </TableHead>
                  <TableHead onClick={() => setSorting('email')} className="cursor-pointer">
                    Email{renderSortArrow('email')}
                  </TableHead>
                  <TableHead onClick={() => setSorting('phone')} className="cursor-pointer">
                    Phone{renderSortArrow('phone')}
                  </TableHead>
                  <TableHead onClick={() => setSorting('address')} className="cursor-pointer">
                    Address{renderSortArrow('address')}
                  </TableHead>
                  <TableHead>Society</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                      No members found
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.name}</TableCell>
                      <TableCell>{renderMemberTypeText(member.member_type)}</TableCell>
                      <TableCell>{member.email}</TableCell>
                      <TableCell>{member.phone}</TableCell>
                      <TableCell>{member.address}</TableCell>
                      <TableCell>{getSocietyName(member.society_id)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {canManageMembers && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openEditDialog(member)}
                                title="Edit member"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => confirmDeleteMember(member)}
                                title="Delete member"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Add Member Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Member</DialogTitle>
              <DialogDescription>
                Fill in the details to add a new society member.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddMember)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="society_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Society</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select society" />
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select member type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="MEMBER">Regular Member</SelectItem>
                            <SelectItem value="SCT">SCT</SelectItem>
                            <SelectItem value="COMMITTEE">Committee</SelectItem>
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
                          <Input {...field} />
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
                        <FormLabel>Tenant Name (if any)</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                        <FormLabel>Wing/Building Number</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                          <Input {...field} />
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
                        <FormControl>
                          <Input {...field} placeholder="e.g. 1BHK, 2BHK" />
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
                        <FormLabel>Primary Contact Number</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input {...field} type="email" />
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
                        <FormLabel>Owner Contact Number</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                        <FormLabel>Tenant Contact Number</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                          <Input {...field} type="number" min="0" />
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
                        <FormLabel>Four Wheelers</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" min="0" />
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
                          <Input {...field} type="number" min="0" />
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
                          <Input {...field} type="number" min="0" />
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
                          <Input {...field} type="number" min="0" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="stilt"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Stilt Parking</FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="has_maid"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Has Maid</FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="has_pet"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Has Pet</FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="has_share_certificate"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Has Share Certificate</FormLabel>
                        </div>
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
                        <Textarea {...field} rows={3} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Adding...' : 'Add Member'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Edit Member Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Member</DialogTitle>
              <DialogDescription>
                Update member details below.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleEditMember)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="society_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Society</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select society" />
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select member type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="MEMBER">Regular Member</SelectItem>
                            <SelectItem value="SCT">SCT</SelectItem>
                            <SelectItem value="COMMITTEE">Committee</SelectItem>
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
                          <Input {...field} />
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
                        <FormLabel>Tenant Name (if any)</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                        <FormLabel>Wing/Building Number</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                          <Input {...field} />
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
                        <FormControl>
                          <Input {...field} placeholder="e.g. 1BHK, 2BHK" />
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
                        <FormLabel>Primary Contact Number</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input {...field} type="email" />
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
                        <FormLabel>Owner Contact Number</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                        <FormLabel>Tenant Contact Number</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                          <Input {...field} type="number" min="0" />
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
                        <FormLabel>Four Wheelers</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" min="0" />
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
                          <Input {...field} type="number" min="0" />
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
                          <Input {...field} type="number" min="0" />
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
                          <Input {...field} type="number" min="0" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="stilt"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Stilt Parking</FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="has_maid"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Has Maid</FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="has_pet"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Has Pet</FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="has_share_certificate"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Has Share Certificate</FormLabel>
                        </div>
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
                        <Textarea {...field} rows={3} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Updating...' : 'Update Member'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this member? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteMember} className="bg-destructive text-destructive-foreground">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Bulk Upload Dialog */}
        <Dialog open={isBulkUploadDialogOpen} onOpenChange={setIsBulkUploadDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Bulk Upload Members</DialogTitle>
              <DialogDescription>
                Upload a CSV file with member details.
              </DialogDescription>
            </DialogHeader>
            <Form {...bulkUploadForm}>
              <form onSubmit={bulkUploadForm.handleSubmit(handleBulkUpload)} className="space-y-4">
                <FormField
                  control={bulkUploadForm.control}
                  name="society_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Society</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select society" />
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
                  control={bulkUploadForm.control}
                  name="csv_file"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>CSV File</FormLabel>
                      <FormControl>
                        <Input
                          type="file"
                          accept=".csv,.xlsx,.xls"
                          onChange={(e) => {
                            const files = e.target.files;
                            if (files && files.length > 0) {
                              field.onChange(files);
                            }
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button variant="outline" onClick={handleDownloadTemplate} type="button">
                    Download Template
                  </Button>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Uploading...' : 'Upload'}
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
