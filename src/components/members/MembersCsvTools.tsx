
import React, { useState } from 'react';
import { toast } from 'sonner';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Download, Upload, UserPlus } from 'lucide-react';
import CsvExporter from '../data/CsvExporter';
import CsvImporter from '../data/CsvImporter';
import { importSocietyMembers, exportSocietyMembersTemplate } from '@/integrations/supabase/client';
import { SocietyMember } from '@/lib/database.types';

// Define a type for the export member format
interface ExportableMember {
  flat_number: string;
  wing_building_no: string;
  phone: string;
  email: string;
  flat_owner_name: string;
  tenant_name: string;
  owner_contact: string;
  tenant_contact: string;
  flat_type: string;
  flat_area_sqft: number;
  member_type: string;
  has_share_certificate: string;
  has_pet: string;
  has_maid: string;
  stilt: string;
  four_wheelers: number;
  two_wheelers: number;
  maintenance_charge: number;
  parking_charges: number;
  outstanding: number;
  remarks: string;
  status: string;
}

interface MembersCsvToolsProps {
  societyId: string;
  members: SocietyMember[];
  onImportComplete: () => void;
  onAddMemberClick: () => void;
}

const MembersCsvTools: React.FC<MembersCsvToolsProps> = ({ 
  societyId, 
  members,
  onImportComplete,
  onAddMemberClick
}) => {
  
  const handleImport = async (data: any[], memberType: string = '') => {
    try {
      if (!data || data.length === 0) {
        toast.error('No data to import');
        return;
      }

      if (!societyId) {
        toast.error('Please select a society first');
        return;
      }

      // Validate required fields
      const missingFields = data.some(item => 
        !item.flat_number || 
        !item.phone || 
        !item.flat_owner_name
      );

      if (missingFields) {
        toast.error('Some required fields are missing (flat number, phone, or owner name)');
        return;
      }

      // Add member_type if specified
      const processedData = memberType ? 
        data.map(item => ({...item, member_type: memberType})) : 
        data;

      // Import the data
      await importSocietyMembers(societyId, processedData);
      
      toast.success(`Members imported successfully${memberType ? ` as ${memberType}` : ''}`);
      
      // Refresh the members list
      onImportComplete();
    } catch (error: any) {
      console.error('Import error:', error);
      toast.error(`Import failed: ${error.message || 'Unknown error'}`);
    }
  };

  const validateImportData = (data: any[]) => {
    // Basic validation
    if (!data || data.length === 0) {
      return { valid: false, message: 'No data found in CSV file' };
    }
    
    // Check for required fields
    for (let i = 0; i < data.length; i++) {
      if (!data[i].flat_number) {
        return { valid: false, message: `Row ${i+1}: Missing flat number` };
      }
      
      if (!data[i].phone) {
        return { valid: false, message: `Row ${i+1}: Missing phone number` };
      }
    }
    
    return { valid: true };
  };

  // Format the data for export
  const formatMembersForExport = (filter?: string): ExportableMember[] => {
    let filteredMembers = members;
    
    if (filter) {
      filteredMembers = members.filter(member => member.member_type === filter);
    }
    
    return filteredMembers.map(member => ({
      flat_number: member.flat_number,
      wing_building_no: member.wing_building_no || '',
      phone: member.phone,
      email: member.email || '',
      flat_owner_name: member.flat_owner_name || '',
      tenant_name: member.tenant_name || '',
      owner_contact: member.owner_contact || '',
      tenant_contact: member.tenant_contact || '',
      flat_type: member.flat_type || '',
      flat_area_sqft: Number(member.flat_area_sqft || 0),
      member_type: member.member_type || 'owner',
      has_share_certificate: member.has_share_certificate ? 'true' : 'false',
      has_pet: member.has_pet ? 'true' : 'false',
      has_maid: member.has_maid ? 'true' : 'false',
      stilt: member.stilt ? 'true' : 'false',
      four_wheelers: Number(member.four_wheelers || 0),
      two_wheelers: Number(member.two_wheelers || 0),
      maintenance_charge: Number(member.maintenance_charge || 0),
      parking_charges: Number(member.parking_charges || 0),
      outstanding: Number(member.outstanding || 0),
      remarks: member.remarks || '',
      status: member.status || 'active'
    }));
  };

  // Generate an empty template for users to fill
  const getTemplate = (memberType?: string): ExportableMember[] => {
    const template = exportSocietyMembersTemplate();
    if (memberType) {
      // Ensure the returned template matches ExportableMember type with number values
      return (template as Array<any>).map(item => {
        const updatedItem = {
          ...item,
          member_type: memberType,
          flat_area_sqft: Number(item.flat_area_sqft || 0),
          four_wheelers: Number(item.four_wheelers || 0),
          two_wheelers: Number(item.two_wheelers || 0),
          maintenance_charge: Number(item.maintenance_charge || 0),
          parking_charges: Number(item.parking_charges || 0),
          outstanding: Number(item.outstanding || 0),
        };
        return updatedItem as ExportableMember;
      });
    }
    
    // Same treatment for template without member type
    return (template as Array<any>).map(item => ({
      ...item,
      flat_area_sqft: Number(item.flat_area_sqft || 0),
      four_wheelers: Number(item.four_wheelers || 0),
      two_wheelers: Number(item.two_wheelers || 0),
      maintenance_charge: Number(item.maintenance_charge || 0),
      parking_charges: Number(item.parking_charges || 0),
      outstanding: Number(item.outstanding || 0),
    })) as ExportableMember[];
  };

  return (
    <div className="flex items-center flex-wrap gap-2">
      {/* Download Template Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Download Template
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            <CsvExporter
              data={[] as ExportableMember[]}
              filename="self_occupied_members_template"
              buttonText="Self Occupied Template"
              onBeforeExport={() => getTemplate('self_occupied')}
            />
          </DropdownMenuItem>
          <DropdownMenuItem>
            <CsvExporter
              data={[] as ExportableMember[]}
              filename="let_out_members_template"
              buttonText="Let Out Template"
              onBeforeExport={() => getTemplate('let_out')}
            />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Add Bulk Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2">
            <Upload className="h-4 w-4" />
            Add Bulk
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            <CsvImporter
              onImport={(data) => handleImport(data, 'self_occupied')}
              title="Import Self Occupied Members"
              description="Upload a CSV file to import self occupied members."
              validationFn={validateImportData}
              buttonText="Self Occupied"
            />
          </DropdownMenuItem>
          <DropdownMenuItem>
            <CsvImporter
              onImport={(data) => handleImport(data, 'let_out')}
              title="Import Let Out Members"
              description="Upload a CSV file to import let out members."
              validationFn={validateImportData}
              buttonText="Let Out"
            />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Export Members Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export Members
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            <CsvExporter
              data={[] as ExportableMember[]}
              filename={`self_occupied_members_${societyId}`}
              buttonText="Self Occupied Members"
              onBeforeExport={() => formatMembersForExport('self_occupied')}
            />
          </DropdownMenuItem>
          <DropdownMenuItem>
            <CsvExporter
              data={[] as ExportableMember[]}
              filename={`let_out_members_${societyId}`}
              buttonText="Let Out Members"
              onBeforeExport={() => formatMembersForExport('let_out')}
            />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Add Member Button */}
      <Button onClick={onAddMemberClick} disabled={!societyId}>
        <UserPlus className="h-4 w-4 mr-2" />
        Add Member
      </Button>
    </div>
  );
};

export default MembersCsvTools;
