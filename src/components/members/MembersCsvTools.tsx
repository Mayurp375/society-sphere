
import React from 'react';
import CsvImporter from '../data/CsvImporter';
import CsvExporter from '../data/CsvExporter';
import { toast } from 'sonner';
import { importSocietyMembers, exportSocietyMembersTemplate } from '@/integrations/supabase/client';
import { SocietyMember } from '@/lib/database.types';
import { Button } from '@/components/ui/button';
import { FileSpreadsheet, Download, UserPlus } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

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
      remarks: member.remarks || '',
      status: member.status || 'active'
    })) as unknown as SocietyMember[];
  };

  // Generate an empty template for users to fill
  const getTemplate = () => {
    // Cast the template to any[] since it's just for export and doesn't need to match SocietyMember exactly
    return exportSocietyMembersTemplate() as any[];
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <TooltipProvider>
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
                  className: "flex items-center gap-2 h-10 px-4",
                  "aria-label": "Import members from CSV file"
                }}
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
                  className: "flex items-center gap-2 h-10 px-4",
                  "aria-label": "Export members to CSV file"
                }}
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
                onBeforeExport={getTemplate}
                buttonProps={{
                  variant: "outline",
                  className: "flex items-center gap-2 h-10 px-4",
                  "aria-label": "Download CSV template for member import"
                }}
                buttonIcon={<Download className="h-4 w-4" />}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Download a template CSV file to fill with member data</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
};

export default MembersCsvTools;
