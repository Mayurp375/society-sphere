
import React from 'react';
import CsvImporter from '../data/CsvImporter';
import CsvExporter from '../data/CsvExporter';
import { toast } from 'sonner';
import { importSocietyMembers, exportSocietyMembersTemplate } from '@/integrations/supabase/client';
import { SocietyMember } from '@/lib/database.types';
import { Button } from '@/components/ui/button';
import { FileSpreadsheet, Download, UserPlus, Home, Building } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';

interface MembersCsvToolsProps {
  societyId: string;
  members: SocietyMember[];
  onImportComplete: () => void;
}

const MembersCsvTools: React.FC<MembersCsvToolsProps> = ({ 
  societyId, 
  members,
  onImportComplete 
}) => {
  
  const handleImport = async (data: any[]) => {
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

      // Import the data
      await importSocietyMembers(societyId, data);
      
      toast.success('Members imported successfully');
      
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

  // Format the data for export - create a proper export format that omits database-specific fields
  const formatMembersForExport = () => {
    return members.map(member => ({
      flat_number: member.flat_number,
      wing_building_no: member.wing_building_no || '',
      phone: member.phone,
      email: member.email || '',
      flat_owner_name: member.flat_owner_name || '',
      tenant_name: member.tenant_name || '',
      owner_contact: member.owner_contact || '',
      tenant_contact: member.tenant_contact || '',
      flat_type: member.flat_type || '',
      flat_area_sqft: member.flat_area_sqft || 0,
      member_type: member.member_type || 'owner',
      has_share_certificate: member.has_share_certificate ? 'true' : 'false',
      has_pet: member.has_pet ? 'true' : 'false',
      has_maid: member.has_maid ? 'true' : 'false',
      stilt: member.stilt ? 'true' : 'false',
      four_wheelers: member.four_wheelers || 0,
      two_wheelers: member.two_wheelers || 0,
      maintenance_charge: member.maintenance_charge || 0,
      parking_charges: member.parking_charges || 0,
      outstanding: member.outstanding || 0,
      occupancy_status: member.occupancy_status || '',
      remarks: member.remarks || '',
      status: member.status || 'active'
    })) as unknown as SocietyMember[];
  };

  // Filter members by occupancy status
  const filterMembersByOccupancy = (occupancyStatus: 'self_occupied' | 'let_out') => {
    return members
      .filter(member => member.occupancy_status === occupancyStatus)
      .map(member => ({
        ...member,
        occupancy_status: occupancyStatus
      })) as unknown as SocietyMember[];
  };

  // Generate an empty template with the specified occupancy status
  const getTemplate = (occupancyStatus?: 'self_occupied' | 'let_out') => {
    const template = exportSocietyMembersTemplate();
    
    if (occupancyStatus) {
      return template.map(item => ({
        ...item,
        occupancy_status: occupancyStatus
      }));
    }
    
    return template as any[];
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <TooltipProvider>
        {/* General export/import buttons */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <CsvImporter
                onImport={handleImport}
                title="Import Members"
                description="Upload a CSV file to import society members. Download the template first if you're unsure about the format."
                validationFn={validateImportData}
                buttonText="Import Members"
                buttonProps={{
                  variant: "outline",
                  "aria-label": "Import members from CSV file"
                }}
                className="flex items-center gap-2 h-10 px-4"
                buttonIcon={<FileSpreadsheet className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Import members from a CSV file</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <CsvExporter
                data={members}
                filename={`society_members_${societyId}`}
                buttonText="Export Members"
                onBeforeExport={formatMembersForExport}
                buttonProps={{
                  variant: "outline",
                  "aria-label": "Export members to CSV file"
                }}
                className="flex items-center gap-2 h-10 px-4"
                buttonIcon={<Download className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Export members to a CSV file</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <CsvExporter
                data={[]}
                filename="society_members_template"
                buttonText="Download Template"
                onBeforeExport={() => getTemplate()}
                buttonProps={{
                  variant: "outline",
                  "aria-label": "Download CSV template for member import"
                }}
                className="flex items-center gap-2 h-10 px-4"
                buttonIcon={<Download className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Download a template CSV file to fill with member data</p>
          </TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="h-8 mx-2" />
        
        {/* Self Occupied specific buttons */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <CsvExporter
                data={[]}
                filename="self_occupied_members_template"
                buttonText="Self-Occupied Template"
                onBeforeExport={() => getTemplate('self_occupied')}
                buttonProps={{
                  variant: "outline",
                  "aria-label": "Download Self-Occupied CSV template"
                }}
                className="flex items-center gap-2 h-10 px-4"
                buttonIcon={<Home className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Download a template for Self-Occupied members</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <CsvImporter
                onImport={handleImport}
                title="Import Self-Occupied Members"
                description="Upload a CSV file with self-occupied member details"
                validationFn={validateImportData}
                buttonText="Import Self-Occupied"
                templateType="self_occupied"
                buttonProps={{
                  variant: "outline",
                  "aria-label": "Import self-occupied members"
                }}
                className="flex items-center gap-2 h-10 px-4"
                buttonIcon={<Home className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Import Self-Occupied members from CSV</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <CsvExporter
                data={filterMembersByOccupancy('self_occupied')}
                filename="self_occupied_members"
                buttonText="Export Self-Occupied"
                onBeforeExport={() => filterMembersByOccupancy('self_occupied')}
                buttonProps={{
                  variant: "outline",
                  "aria-label": "Export self-occupied members"
                }}
                className="flex items-center gap-2 h-10 px-4"
                buttonIcon={<Home className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Export Self-Occupied members to CSV</p>
          </TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="h-8 mx-2" />
        
        {/* Let Out specific buttons */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <CsvExporter
                data={[]}
                filename="let_out_members_template"
                buttonText="Let-Out Template"
                onBeforeExport={() => getTemplate('let_out')}
                buttonProps={{
                  variant: "outline",
                  "aria-label": "Download Let-Out CSV template"
                }}
                className="flex items-center gap-2 h-10 px-4"
                buttonIcon={<Building className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Download a template for Let-Out members</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <CsvImporter
                onImport={handleImport}
                title="Import Let-Out Members"
                description="Upload a CSV file with let-out member details"
                validationFn={validateImportData}
                buttonText="Import Let-Out"
                templateType="let_out"
                buttonProps={{
                  variant: "outline",
                  "aria-label": "Import let-out members"
                }}
                className="flex items-center gap-2 h-10 px-4"
                buttonIcon={<Building className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Import Let-Out members from CSV</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <CsvExporter
                data={filterMembersByOccupancy('let_out')}
                filename="let_out_members"
                buttonText="Export Let-Out"
                onBeforeExport={() => filterMembersByOccupancy('let_out')}
                buttonProps={{
                  variant: "outline",
                  "aria-label": "Export let-out members"
                }}
                className="flex items-center gap-2 h-10 px-4"
                buttonIcon={<Building className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Export Let-Out members to CSV</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
};

export default MembersCsvTools;
